import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { RedisModule } from './redis/redis.module';
import { UserModule } from './user/user.module';
import { ActivityModule } from './activity/activity.module';
import { LeaderboardModule } from './leaderboard/leaderboard.module';
@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    MongooseModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        uri: configService.get<string>('MONGODB_URI'),
      }),
    }),
    RedisModule,
    UserModule,
    ActivityModule,
    LeaderboardModule,
  ],
})
export class AppModule {}
