import { Module } from '@nestjs/common';
import { AccountsController } from './accounts.controller';
import { AccountsService } from './accounts.service';
import { RolesGuard } from '../auth/roles.guard';
import { AuthModule } from '../auth/auth.module';
@Module({ imports: [AuthModule], controllers: [AccountsController], providers: [AccountsService, RolesGuard] })
export class AccountsModule {}
