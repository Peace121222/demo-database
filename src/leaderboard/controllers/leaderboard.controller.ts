import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';

import { UpdateScoreRequestDto, LeaderboardEntryDto } from '../dtos';
import { LeaderboardService } from '../services';

@Controller('leaderboard')
export class LeaderboardController {
  constructor(private leaderboardService: LeaderboardService) {}

  @Post('/score')
  public async updateScore(
    @Body() updateScoreRequestDto: UpdateScoreRequestDto,
  ): Promise<void> {
    await this.leaderboardService.updateScore(updateScoreRequestDto);
  }

  @Get('/:eventId/top')
  public async getTop(
    @Param('eventId') eventId: string,
  ): Promise<LeaderboardEntryDto[]> {
    const topPlayers = await this.leaderboardService.getTopPlayers(eventId);
    return plainToInstance(LeaderboardEntryDto, topPlayers, {
      excludeExtraneousValues: true,
    });
  }
}
