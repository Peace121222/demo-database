import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type ActivityDocument = HydratedDocument<Activity>;

@Schema({ timestamps: true, collection: 'activities' })
export class Activity {
  @Prop({ type: Types.ObjectId, required: true, ref: 'User' })
  public userId!: Types.ObjectId;

  @Prop({ required: true })
  public eventId!: string;

  @Prop({ required: true })
  public actionType!: string;

  @Prop({ required: true })
  public scoreChange!: number;

  createdAt!: Date;
  updatedAt!: Date;
}

export const ActivitySchema = SchemaFactory.createForClass(Activity);
