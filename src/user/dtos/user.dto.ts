import { Expose, Transform } from 'class-transformer';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { Types } from 'mongoose';

export class CreateUserDto {
  @IsNotEmpty()
  @IsString()
  public readonly username!: string;

  @IsOptional()
  @IsString()
  public readonly avatar?: string;
}

export class UserResponseDto {
  @Expose()
  @Transform(({ obj }: { obj: { _id: Types.ObjectId } }) => obj._id.toString())
  _id!: string;

  @Expose()
  username!: string;

  @Expose()
  avatar!: string;

  @Expose()
  totalScore!: number;

  @Expose()
  createdAt!: Date;
}
