import { Body, Controller, Delete, Get, Param, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { CreateClassDto, InviteDto } from './classes.dto';
import { ClassesService } from './classes.service';
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('classes')
export class ClassesController {
  constructor(private service: ClassesService) {}
  @Get() list(@CurrentUser() user: any) { return this.service.list(user); }
  @Post() @Roles('ADMIN', 'BCS') create(@Body() body: CreateClassDto, @CurrentUser() user: any) { return this.service.create(body.name, user); }
  @Post(':id/invitations') @Roles('ADMIN', 'BCS') invite(@Param('id') id: string, @Body() body: InviteDto, @CurrentUser() user: any) { return this.service.invite(id, body.identifier, user); }
  @Delete(':id/members/:memberId') @Roles('ADMIN') removeMember(@Param('id') id: string, @Param('memberId') memberId: string) { return this.service.removeMember(id, memberId); }
  @Delete(':id') @Roles('ADMIN', 'BCS') remove(@Param('id') id: string, @CurrentUser() user: any) { return this.service.remove(id, user); }
}
