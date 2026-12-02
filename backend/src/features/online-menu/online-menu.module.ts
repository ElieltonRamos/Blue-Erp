import { Module } from '@nestjs/common';
import { OnlineMenuService } from './online-menu.service';
import { OnlineMenuController } from './online-menu.controller';

@Module({
  controllers: [OnlineMenuController],
  providers: [OnlineMenuService],
})
export class OnlineMenuModule {}
