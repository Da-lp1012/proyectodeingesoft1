import { Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { AppExceptionFilter } from './common/app_exception_filter';
import { DbModule } from './db/db_module';
import { DashboardModule } from './modules/dashboard/dashboard_module';
import { HealthModule } from './modules/health/health_module';
import { ItemModule } from './modules/items/item_module';

// Raíz de composición: une los módulos y registra el filtro de errores global.
// DashboardModule agrega RF-ARB-07 (mover tarjetas, T3.2 / SLAC-9) a la aplicación.
@Module({
  imports: [DbModule, HealthModule, ItemModule, DashboardModule],
  providers: [{ provide: APP_FILTER, useClass: AppExceptionFilter }],
})
export class AppModule {}
