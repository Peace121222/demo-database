import { Injectable, Inject } from '@nestjs/common';
import { Redis } from 'ioredis';
import { UpdateScoreInterface } from '../interfaces';
import { ActivityService } from '../../activity/services';

@Injectable()
export class LeaderboardService {
  constructor(
    @Inject('REDIS_CLIENT') private readonly redis: Redis,
    private readonly activityService: ActivityService,
  ) {}

  public async updateScore(data: UpdateScoreInterface): Promise<void> {
    await this.redis.zincrby(
      `challenge:${data.eventId}:leaderboard`,
      data.scoreChange,
      data.userId,
    );

    const log = JSON.stringify({
      action: data.actionType,
      scoreChange: data.scoreChange,
      time: new Date(),
    });
    await this.redis.lpush(`recent:${data.userId}`, log);
    await this.redis.ltrim(`recent:${data.userId}`, 0, 9);

    await this.activityService
      .logActivity({
        userId: data.userId,
        eventId: data.eventId,
        actionType: data.actionType,
        scoreChange: data.scoreChange,
      })
      .catch();
  }

  public async getUserRank(eventId: string, userId: string): Promise<any> {
    const score = await this.redis.zscore(
      `challenge:${eventId}:leaderboard`,
      userId,
    );
    const rank = await this.redis.zrevrank(
      `challenge:${eventId}:leaderboard`,
      userId,
    );

    return {
      userId,
      score: score ? parseFloat(score) : 0,
      rank: rank !== null ? rank + 1 : null,
    };
  }

  public async getFullProfileCache(userId: string): Promise<any> {
    const profile = await this.redis.hgetall(`user:${userId}`);
    const recentActivities = await this.redis.lrange(`recent:${userId}`, 0, 9);

    return {
      profile,
      recentActivities: recentActivities.map((log): any => JSON.parse(log)),
    };
  }

  public async getTopPlayers(
    eventId: string,
    topN: number = 20,
  ): Promise<any[]> {
    const top = await this.redis.zrevrange(
      `challenge:${eventId}:leaderboard`,
      0,
      topN - 1,
      'WITHSCORES',
    );
    const results = [];
    for (let i = 0; i < top.length; i += 2) {
      results.push({
        rank: i / 2 + 1,
        userId: top[i],
        score: parseFloat(top[i + 1]),
      });
    }
    return results;
  }
}
