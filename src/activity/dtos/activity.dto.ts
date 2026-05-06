import { Expose, Transform } from 'class-transformer';
import { Types } from 'mongoose';

export class ActivityResponseDto {
  @Expose()
  @Transform(({ obj }: { obj: { _id: Types.ObjectId } }) => obj._id.toString())
  _id!: string;

  @Expose()
  @Transform(({ obj }: { obj: { userId: Types.ObjectId } }) =>
    obj.userId.toString(),
  )
  userId!: string;

  @Expose()
  eventId!: string;

  @Expose()
  actionType!: string;

  @Expose()
  scoreChange!: number;

  @Expose()
  createdAt!: Date;
}
