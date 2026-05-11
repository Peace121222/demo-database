import { Injectable, Inject } from '@nestjs/common';
import { Redis } from 'ioredis';
import { UpdateScoreInterface } from '../interfaces';
import { ActivityService } from '../../activity/services';
import { UserService } from '../../user/services';

@Injectable()
export class LeaderboardService {
  constructor(
    @Inject('REDIS_CLIENT') private readonly redis: Redis,
    private readonly activityService: ActivityService,
    private readonly userService: UserService,
  ) {}

  public async getTopPlayers(scope: string, id?: string): Promise<any[]> {
    const key = id ? `leaderboards:${scope}:${id}` : `leaderboards:${scope}`;
    let top = await this.redis.zrevrange(key, 0, -1, 'WITHSCORES');

    if (top.length === 0) {
      const pipeline = this.redis.pipeline();

      if (scope === 'global') {
        const allUsers = await this.userService.findAll();
        allUsers.forEach((u) =>
          pipeline.zadd(key, u.totalScore, u._id.toString()),
        );
      } else if (id) {
        // Áp dụng cho daily, weekly, monthly và event
        // Lưu ý: activityService.getTopFromDb cần hỗ trợ filter theo scope và id
        const dbData = await this.activityService.getTopFromDb(scope, id, 1000);
        dbData.forEach((item) =>
          pipeline.zadd(key, item.total, item._id.toString()),
        );
      }

      await pipeline.exec();
      top = await this.redis.zrevrange(key, 0, -1, 'WITHSCORES');
    }

    const redisData = [];
    for (let i = 0; i < top.length; i += 2) {
      redisData.push({ userId: top[i], score: parseFloat(top[i + 1]) });
    }

    const userIds = redisData.map((item) => item.userId);
    const dbUsers = await this.userService.findByIds(userIds);
    const userMap = new Map(dbUsers.map((u) => [u._id.toString(), u]));

    return redisData.map((item, index) => {
      const userDoc = userMap.get(item.userId);
      return {
        rank: index + 1,
        userId: item.userId,
        username: userDoc?.username || 'Unknown',
        avatar: userDoc?.avatar || null,
        score: item.score,
      };
    });
  }

  public async updateScore(data: UpdateScoreInterface): Promise<void> {
    const { userId, eventId, scoreChange, actionType } = data;
    const { day, week, month } = this.getTimeKeys();
    const pipeline = this.redis.multi();
    pipeline.zincrby('leaderboards:global', scoreChange, userId);
    pipeline.zincrby(`leaderboards:event:${eventId}`, scoreChange, userId);
    pipeline.zincrby(`leaderboards:daily:${day}`, scoreChange, userId);
    pipeline.zincrby(`leaderboards:weekly:${week}`, scoreChange, userId);
    pipeline.zincrby(`leaderboards:monthly:${month}`, scoreChange, userId);
    const log = JSON.stringify({
      action: actionType,
      score: scoreChange,
      at: new Date(),
    });
    pipeline.lpush(`recent:${userId}`, log);
    pipeline.ltrim(`recent:${userId}`, 0, 9);
    await pipeline.exec();
    await this.userService.updateTotalScore(userId, scoreChange).catch();
    await this.activityService.logActivity(data).catch();
  }

  private getTimeKeys() {
    const now = new Date();
    const day = now.toISOString().split('T')[0];
    const month = day.substring(0, 7);
    const d = new Date(
      Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()),
    );
    const dayNum = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    const weekNo = Math.ceil(
      ((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7,
    );
    return { day, week: `${d.getUTCFullYear()}-W${weekNo}`, month };
  }

  public async getUserRank(scope: string, userId: string, id?: string) {
    const key = id ? `leaderboards:${scope}:${id}` : `leaderboards:${scope}`;
    const score = await this.redis.zscore(key, userId);
    const rank = await this.redis.zrevrank(key, userId);
    return {
      scope,
      userId,
      score: score ? parseFloat(score) : 0,
      rank: rank !== null ? rank + 1 : null,
    };
  }

  public async getUserRankQueryDb(scope: string, userId: string) {
    const user = await this.userService.findById(userId);
    const score = user.totalScore;
    const higherCount = await this.userService.countHigherScore(score);
    return {
      scope,
      userId,
      score,
      rank: higherCount + 1,
    };
  }

  public async getFullProfile(userId: string) {
    const startTime = performance.now();
    const profileKey = `user:${userId}`;
    const recentKey = `recent:${userId}`;

    let profile = await this.redis.hgetall(profileKey);
    let recent = await this.redis.lrange(recentKey, 0, 9);

    if (Object.keys(profile).length === 0) {
      const user = await this.userService.findById(userId);
      const profileData = {
        username: user.username,
        avatar: user.avatar || 'default.png',
        totalScore: user.totalScore.toString(),
      };
      await this.redis.hset(profileKey, profileData);
      await this.redis.expire(profileKey, 3600);
      profile = profileData;

      const dbRecent = await this.activityService.findRecentByUserId(
        userId,
        10,
      );
      if (dbRecent.length > 0) {
        const pipeline = this.redis.pipeline();
        dbRecent.reverse().forEach((act) => {
          pipeline.lpush(
            recentKey,
            JSON.stringify({
              action: act.actionType,
              score: act.scoreChange,
              at: act.createdAt,
            }),
          );
        });
        pipeline.ltrim(recentKey, 0, 9);
        await pipeline.exec();
        recent = await this.redis.lrange(recentKey, 0, 9);
      }
    }

    const endTime = performance.now();
    return {
      profile,
      activities: recent.map((item) => JSON.parse(item) as Record<string, any>),
      executionTimeMs: (endTime - startTime).toFixed(4),
    };
  }

  public async runSimulation(payload: {
    iterations: number;
    intervalMs: number;
  }) {
    const { iterations, intervalMs } = payload;
    const users = await this.userService.findAll();

    for (let i = 0; i < iterations; i++) {
      const batchSize = users.length;
      const batchUpdates = [];

      for (let j = 0; j < batchSize; j++) {
        const randomUser = users[Math.floor(Math.random() * users.length)];
        const randomScore = Math.floor(Math.random() * 1000) + 10;

        batchUpdates.push(
          this.updateScore({
            userId: randomUser._id.toString(),
            eventId: 'sim',
            scoreChange: randomScore,
            actionType: 'SIM',
          }),
        );
      }

      await Promise.all(batchUpdates);
      await new Promise((r) => setTimeout(r, intervalMs));
    }
  }

  public async boostLowestUser(): Promise<any> {
    const key = 'leaderboards:global';
    const lowest = await this.redis.zrange(key, 0, 0);

    if (lowest.length === 0) return { message: 'No users found in Redis' };

    const userId = lowest[0];
    await this.updateScore({
      userId,
      eventId: 'admin_boost',
      scoreChange: 10000,
      actionType: 'LOWEST_USER_BOOST',
    });

    const newRank = await this.getUserRank('global', userId);
    return { userId, added: 10000, newRank: newRank.rank };
  }

  public async generateHistoryData(count: number): Promise<void> {
    const users = await this.userService.findAll();
    const eventTypes = ['sim', 'sim1'];

    for (let i = 0; i < count; i++) {
      const randomUser = users[Math.floor(Math.random() * users.length)];
      const randomEvent =
        eventTypes[Math.floor(Math.random() * eventTypes.length)];
      const randomScore = Math.floor(Math.random() * 50) + 10;

      const randomDay = Math.floor(Math.random() * 10) + 1;
      const pastDate = new Date(
        2026,
        4,
        randomDay,
        Math.floor(Math.random() * 23),
        Math.floor(Math.random() * 59),
      );

      await this.activityService.logPastActivity(
        {
          userId: randomUser._id.toString(),
          eventId: randomEvent,
          actionType: 'HISTORY_GEN',
          scoreChange: randomScore,
        },
        pastDate,
      );

      await this.userService
        .updateTotalScore(randomUser._id.toString(), randomScore)
        .catch();
    }
  }
}
