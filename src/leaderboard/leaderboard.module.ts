import { Module } from '@nestjs/common';
import { ActivityModule } from 'src/activity/activity.module';
import { LeaderboardController } from './controllers';
import { LeaderboardService } from './services';

@Module({
  imports: [ActivityModule],
  controllers: [LeaderboardController],
  providers: [LeaderboardService],
  exports: [LeaderboardService],
})
export class LeaderboardModule {}
