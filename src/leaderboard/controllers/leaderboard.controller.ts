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

  @Get('/:scope/ranks/:userId/db')
  public async getUserRankQueryDb(
    @Param('scope') scope: string,
    @Param('userId') userId: string,
  ): Promise<any> {
    return this.leaderboardService.getUserRankQueryDb(scope, userId);
  }

  @Get('/profiles/:userId')
  public async getProfile(@Param('userId') userId: string): Promise<any> {
    return this.leaderboardService.getFullProfile(userId);
  }

  @Post('/simulation')
  public async startDemo(
    @Body() config: { iterations: number; intervalMs: number },
  ) {
    await this.leaderboardService
      .runSimulation(config)
      .catch((err) => console.error(err));
    return { message: 'Demo simulation started', status: 'RUNNING' };
  }

  @Post('/demo/boost-lowest')
  public async boostLowest() {
    await this.leaderboardService.boostLowestUser();
  }

  @Post('/generate-history')
  public async generateHistory(@Body() body: { count: number }) {
    await this.leaderboardService.generateHistoryData(body.count || 100);
    return {
      message: `Successfully generated ${body.count || 100} history activities for May 2026`,
      status: 'SUCCESS',
    };
  }
}
