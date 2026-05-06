import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { LogActivityInterface } from '../interfaces';
import { Activity, ActivityDocument } from '../schemas';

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

  public async getUserActivities(
    userId: string,
    limit: number = 10,
  ): Promise<ActivityDocument[]> {
    return this.activityModel
      .find({ userId: new Types.ObjectId(userId) })
      .sort({ createdAt: -1 })
      .limit(limit);
  }
}
