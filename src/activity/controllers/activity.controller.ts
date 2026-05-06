import { Controller, Get, Param, Query } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { ActivityResponseDto } from '../dtos';
import { ActivityService } from '../services';

@Controller('activities')
export class ActivityController {
  constructor(private activityService: ActivityService) {}

  @Get('/user/:userId')
  public async getUserActivities(
    @Param('userId') userId: string,
    @Query('limit') limit: number,
  ): Promise<ActivityResponseDto[]> {
    const activities = await this.activityService.getUserActivities(
      userId,
      limit || 10,
    );
    return plainToInstance(ActivityResponseDto, activities, {
      excludeExtraneousValues: true,
    });
  }
}
