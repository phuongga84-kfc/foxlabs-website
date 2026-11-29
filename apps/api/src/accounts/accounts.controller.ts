import { Controller, Delete, Get, Param, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { AccountsService } from './accounts.service';
@UseGuards(JwtAuthGuard, RolesGuard) @Roles('ADMIN') @Controller('admin/accounts')
export class AccountsController {
  constructor(private service: AccountsService) {}
  @Get('bcs') listBcs() { return this.service.listBcs(); }
  @Delete('bcs/:id') removeBcs(@Param('id') id: string) { return this.service.removeBcs(id); }
}
