import { Module } from '@nestjs/common';
import { OnlineMenuService } from './online-menu.service';
import { OnlineMenuController } from './online-menu.controller';
import { OnlineStoreService } from './online-store.service';
import { OnlineCatalogService } from './online-catalog.service';
import { OnlineOrderPricingService } from './online-order-pricing.service';
import { OnlineOrdersService } from './online-orders.service';
import { ProductsModule } from '../products/products.module';
import { OrdersModule } from '../../orders/orders.module';

@Module({
  imports: [ProductsModule, OrdersModule],
  controllers: [OnlineMenuController],
  providers: [OnlineMenuService, OnlineStoreService, OnlineCatalogService, OnlineOrderPricingService, OnlineOrdersService],
})
export class OnlineMenuModule {}
