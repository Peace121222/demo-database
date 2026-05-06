import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { CreateUserDto, UserResponseDto } from '../dtos';
import { UserService } from '../services';

@Controller('users')
export class UserController {
  constructor(private userService: UserService) {}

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
}
