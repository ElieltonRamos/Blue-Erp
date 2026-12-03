import { Module } from '@nestjs/common';
import { OnlineMenuService } from './online-menu.service';
import { OnlineMenuController } from './online-menu.controller';
import { OnlineStoreService } from './online-store.service';
import { OnlineCatalogService } from './online-catalog.service';
import { ProductsModule } from '../products/products.module';

@Module({
  imports: [ProductsModule],
  controllers: [OnlineMenuController],
  providers: [OnlineMenuService, OnlineStoreService, OnlineCatalogService],
})
export class OnlineMenuModule {}
