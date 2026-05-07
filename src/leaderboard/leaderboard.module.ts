import { Module } from '@nestjs/common';
import { LeaderboardController } from './controllers';
import { LeaderboardService } from './services';
import { ActivityModule } from '../activity/activity.module';
import { UserModule } from '../user/user.module';

@Module({
  imports: [ActivityModule, UserModule],
  controllers: [LeaderboardController],
  providers: [LeaderboardService],
  exports: [LeaderboardService],
})
export class LeaderboardModule {}
