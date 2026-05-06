import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type UserDocument = HydratedDocument<User>;

@Schema({ timestamps: true, collection: 'users' })
export class User {
  @Prop({ required: true, unique: true })
  public username!: string;

  @Prop({ default: null })
  public avatar!: string;

  @Prop({ default: 0 })
  public totalScore!: number;
}

export const UserSchema = SchemaFactory.createForClass(User);
