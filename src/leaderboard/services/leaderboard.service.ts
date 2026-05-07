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

  private getTimeKeys(): { day: string; week: string; month: string } {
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
    const week = `${d.getUTCFullYear()}-W${weekNo}`;

    return { day, week, month };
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

  public async getTopPlayers(scope: string, id?: string): Promise<any[]> {
    const key = id ? `leaderboards:${scope}:${id}` : `leaderboards:${scope}`;
    const top = await this.redis.zrevrange(key, 0, 19, 'WITHSCORES');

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

  public async getUserRank(
    scope: string,
    userId: string,
    id?: string,
  ): Promise<any> {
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

  public async getFullProfileCache(userId: string): Promise<any> {
    const profile = await this.redis.hgetall(`user:${userId}`);
    const recent = await this.redis.lrange(`recent:${userId}`, 0, 9);

    return {
      profile,
      activities: recent.map((item): any => JSON.parse(item)),
    };
  }
}
