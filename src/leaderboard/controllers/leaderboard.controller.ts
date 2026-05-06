import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import {
  LeaderboardEntryDto,
  UpdateScoreRequestDto,
} from '../dtos/leaderboard.dto';
import { LeaderboardService } from '../services/leaderboard.service';

@Controller('leaderboards')
export class LeaderboardController {
  constructor(private leaderboardService: LeaderboardService) {}

  @Post('/:eventId/scores')
  public async updateScore(
    @Param('eventId') eventId: string,
    @Body() updateScoreDto: UpdateScoreRequestDto,
  ): Promise<void> {
    await this.leaderboardService.updateScore({ ...updateScoreDto, eventId });
  }

  @Get('/:eventId')
  public async getTop(
    @Param('eventId') eventId: string,
  ): Promise<LeaderboardEntryDto[]> {
    const topPlayers = await this.leaderboardService.getTopPlayers(eventId);
    return plainToInstance(LeaderboardEntryDto, topPlayers, {
      excludeExtraneousValues: true,
    });
  }

  @Get('/:eventId/ranks/:userId')
  public async getUserRank(
    @Param('eventId') eventId: string,
    @Param('userId') userId: string,
  ): Promise<any> {
    return this.leaderboardService.getUserRank(eventId, userId);
  }

  @Get('/profiles/:userId')
  public async getProfile(@Param('userId') userId: string): Promise<any> {
    return this.leaderboardService.getFullProfileCache(userId);
  }
}
