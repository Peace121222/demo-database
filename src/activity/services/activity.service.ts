import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { LogActivityInterface } from '../interfaces';
import { Activity, ActivityDocument } from '../schemas';

export interface LeaderboardAggregationResult {
  _id: string;
  total: number;
}

@Injectable()
export class ActivityService {
  constructor(
    @InjectModel(Activity.name)
    private readonly activityModel: Model<ActivityDocument>,
  ) {}

  public async logActivity(
    data: LogActivityInterface,
  ): Promise<ActivityDocument> {
    return this.activityModel.create({
      userId: new Types.ObjectId(data.userId),
      eventId: data.eventId,
      actionType: data.actionType,
      scoreChange: data.scoreChange,
    });
  }

  public async logPastActivity(
    data: LogActivityInterface,
    pastDate: Date,
  ): Promise<ActivityDocument> {
    const activity = new this.activityModel({
      userId: new Types.ObjectId(data.userId),
      eventId: data.eventId,
      actionType: data.actionType,
      scoreChange: data.scoreChange,
      createdAt: pastDate,
      updatedAt: pastDate,
    });
    return activity.save();
  }

  public async getUserActivities(
    userId: string,
    limit: number = 10,
  ): Promise<ActivityDocument[]> {
    return this.activityModel
      .find({ userId: new Types.ObjectId(userId) })
      .sort({ createdAt: -1 })
      .limit(limit);
  }

  public async getTopFromDb(
    scope: string,
    id: string,
    limit: number,
  ): Promise<LeaderboardAggregationResult[]> {
    const matchQuery: Record<string, unknown> = {};
    if (scope === 'event') {
      matchQuery['eventId'] = id;
    } else {
      const { start, end } = this.getDateRange(scope, id);
      matchQuery['createdAt'] = { $gte: start, $lt: end };
    }
    return this.activityModel.aggregate<LeaderboardAggregationResult>([
      { $match: matchQuery },
      { $group: { _id: '$userId', total: { $sum: '$scoreChange' } } },
      { $sort: { total: -1 } },
      { $limit: limit },
    ]);
  }

  private getDateRange(scope: string, id: string) {
    let start: Date, end: Date;
    if (scope === 'daily') {
      start = new Date(id);
      end = new Date(id);
      end.setDate(end.getDate() + 1);
    } else if (scope === 'monthly') {
      start = new Date(`${id}-01`);
      end = new Date(start);
      end.setMonth(end.getMonth() + 1);
    } else if (scope === 'weekly') {
      const [year, week] = id.split('-W').map(Number);
      start = new Date(Date.UTC(year, 0, 1));
      const day = start.getUTCDay();
      const diff = day <= 4 ? 1 - day : 8 - day;
      start.setUTCDate(start.getUTCDate() + diff + (week - 1) * 7);
      end = new Date(start);
      end.setUTCDate(end.getUTCDate() + 7);
    } else {
      start = new Date();
      end = new Date();
    }
    return { start, end };
  }

  public async findRecentByUserId(
    userId: string,
    limit: number = 10,
  ): Promise<ActivityDocument[]> {
    return this.activityModel
      .find({ userId: new Types.ObjectId(userId) })
      .sort({ createdAt: -1 })
      .limit(limit)
      .exec();
  }
}
