import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { CreateUserDto, UserResponseDto } from '../dtos';
import { UserService } from '../services';
import { ActivityResponseDto } from '../../activity/dtos';
import { ActivityService } from '../../activity/services';

@Controller('users')
export class UserController {
  constructor(
    private userService: UserService,
    private activityService: ActivityService,
  ) {}

  @Post('/')
  public async create(
    @Body() createUserDto: CreateUserDto,
  ): Promise<UserResponseDto> {
    const user = await this.userService.create(createUserDto);
    return plainToInstance(UserResponseDto, user, {
      excludeExtraneousValues: true,
    });
  }

  @Get('/:userId')
  public async getProfile(
    @Param('userId') userId: string,
  ): Promise<UserResponseDto> {
    const user = await this.userService.findById(userId);
    return plainToInstance(UserResponseDto, user, {
      excludeExtraneousValues: true,
    });
  }

  @Get('/:userId/activities')
  public async getActivities(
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
