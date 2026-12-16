import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { UsersModule } from './users/users.module';
import { PrismaModule } from './common/database/prisma.module';
import { ClientsModule } from './clients/clients.module';
import { IbptModule } from './ibpt/ibpt.module';
import { ExpensesModule } from './expenses/expenses.module';
import { PrimaryMaterialsModule } from './primary-materials/primary-materials.module';
import { ProductsModule } from './features/products/products.module';
import { OrdersModule } from './orders/orders.module';
import { OrderProductionModule } from './order-production/order-production.module';
import { ProductionLocationsModule } from './production-locations/production-locations.module';
import { TablesModule } from './tables/tables.module';
import { SalesModule } from './sales/sales.module';
import { ReportsModule } from './reports/reports.module';
import { LicenseSystemModule } from './license-system/license-system.module';
import { LicenseSystemService } from './license-system/license-system.service';
import { FiscalModule } from './features/fiscal-module/fiscal.module';
import { CategoryModule } from './features/category/category.module';
import { PrinterModule } from './printer/printer.module';
import { TelegramModule } from './telegram/telegram.module';
import { CompanyModule } from './features/company/company.module';
import { CatalogServiceModule } from './features/catalog-service/catalog.module';
import { AssetModule } from './features/asset/asset.module';
import { DocumentModule } from './features/document/document.module';
import { PurchaseModule } from './features/purchase/purchase.module';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'path';
import { UploadsModule } from './common/uploads/uploads.module';
import { OptionGroupModule } from './features/option-group/option-group.module';
import { OnlineMenuModule } from './features/online-menu/online-menu.module';

// ScheduleModule.forRoot(): registra o scheduler global do NestJS (@nestjs/schedule).
// Só pode existir 1x na aplicação — habilita o decorator @Cron nos providers
// de qualquer módulo importado aqui (não precisa repetir em cada módulo).
//
// Cron jobs agendados (ver @Cron nos respectivos services):
// 05:00 scheduled-backup (BackupService)
// 05:30 complete-forgotten-productions (timeZone: America/Sao_Paulo) — resolve produções órfãs antes do cleanup
// 05:45 order-cleanup (OrderCleanupService) — fecha comandas fantasmas, depende do job anterior já ter rodado
// 06:00 daily-report (DailyReportService/Telegram)
// @SingleInstance() nos métodos: evita execução duplicada quando PM2 roda em cluster mode (só instância 0 executa)

@Module({
  imports: [
    ServeStaticModule.forRoot(
      {
        rootPath: join(process.cwd(), 'public', 'frontend', 'browser'),
        exclude: ['/api/{*any}', '/uploads/{*any}', '/cardapio', '/cardapio/{*any}'],
      },
      { rootPath: join(process.cwd(), 'public', 'cardapio-web', 'browser'), serveRoot: '/cardapio', exclude: ['/api/{*any}'] },
      {
        rootPath: join(process.cwd(), 'uploads'),
        serveRoot: '/uploads',
        serveStaticOptions: { index: false, fallthrough: false },
      },
    ),
    ScheduleModule.forRoot(),
    UploadsModule,
    UsersModule,
    PrismaModule,
    CompanyModule,
    ClientsModule,
    IbptModule,
    ExpensesModule,
    PrimaryMaterialsModule,
    ProductsModule,
    OrdersModule,
    OrderProductionModule,
    ProductionLocationsModule,
    TablesModule,
    SalesModule,
    ReportsModule,
    LicenseSystemModule,
    FiscalModule,
    CategoryModule,
    PrinterModule,
    TelegramModule,
    CatalogServiceModule,
    AssetModule,
    DocumentModule,
    PurchaseModule,
    OptionGroupModule,
    OnlineMenuModule,
  ],
  controllers: [AppController],
  providers: [AppService, LicenseSystemService],
})
export class AppModule {}
