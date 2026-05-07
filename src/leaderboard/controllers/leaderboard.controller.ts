import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { UpdateScoreRequestDto, LeaderboardEntryDto } from '../dtos';
import { LeaderboardService } from '../services';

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

  @Get('/:scope')
  public async getTop(
    @Param('scope') scope: string,
    @Query('id') id?: string,
  ): Promise<LeaderboardEntryDto[]> {
    const topPlayers = await this.leaderboardService.getTopPlayers(scope, id);
    return plainToInstance(LeaderboardEntryDto, topPlayers, {
      excludeExtraneousValues: true,
    });
  }

  @Get('/:scope/ranks/:userId')
  public async getUserRank(
    @Param('scope') scope: string,
    @Param('userId') userId: string,
    @Query('id') id?: string,
  ): Promise<any> {
    return this.leaderboardService.getUserRank(scope, userId, id);
  }

  @Get('/profiles/:userId')
  public async getProfile(@Param('userId') userId: string): Promise<any> {
    return this.leaderboardService.getFullProfileCache(userId);
  }
}
