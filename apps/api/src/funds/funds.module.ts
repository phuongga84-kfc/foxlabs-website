import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { ClassesModule } from '../classes/classes.module';
import { FundsController } from './funds.controller';
import { FundsService } from './funds.service';

@Module({ imports: [AuthModule, ClassesModule], controllers: [FundsController], providers: [FundsService] })
export class FundsModule {}
