import { Module } from '@nestjs/common';
import { StudentsController } from './students.controller';
import { StudentsService } from './students.service';
import { ClassesModule } from '../classes/classes.module';
import { AuthModule } from '../auth/auth.module';
@Module({ imports: [AuthModule, ClassesModule], controllers: [StudentsController], providers: [StudentsService] })
export class StudentsModule {}
