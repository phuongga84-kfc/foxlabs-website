import { Module } from '@nestjs/common';
import { ClassesController } from './classes.controller';
import { ClassesService } from './classes.service';
import { RolesGuard } from '../auth/roles.guard';
import { AuthModule } from '../auth/auth.module';
@Module({ imports: [AuthModule], controllers: [ClassesController], providers: [ClassesService, RolesGuard], exports: [ClassesService] })
export class ClassesModule {}
