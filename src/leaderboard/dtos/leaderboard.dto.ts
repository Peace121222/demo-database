import { Expose } from 'class-transformer';
import { IsNotEmpty, IsNumber, IsString } from 'class-validator';

export class UpdateScoreRequestDto {
  @IsNotEmpty()
  @IsString()
  public readonly userId!: string;

  @IsNotEmpty()
  @IsString()
  public readonly eventId!: string;

  @IsNotEmpty()
  @IsString()
  public readonly actionType!: string;

  @IsNotEmpty()
  @IsNumber()
  public readonly scoreChange!: number;
}

export class LeaderboardEntryDto {
  @Expose()
  rank!: number;

  @Expose()
  userId!: string;

  @Expose()
  score!: number;
}
