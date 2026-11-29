import { Global, Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { User, UserSchema } from '../schemas/user.schema';
import { ClassRoom, ClassRoomSchema } from '../schemas/class.schema';
import { Student, StudentSchema } from '../schemas/student.schema';
import { Fund, FundSchema } from '../schemas/fund.schema';
import { FundTransaction, FundTransactionSchema } from '../schemas/fund-transaction.schema';
import { FundRound, FundRoundSchema } from '../schemas/fund-round.schema';
import { FundPayment, FundPaymentSchema } from '../schemas/fund-payment.schema';

@Global()
@Module({
  imports: [MongooseModule.forFeature([
    { name: User.name, schema: UserSchema },
    { name: ClassRoom.name, schema: ClassRoomSchema },
    { name: Student.name, schema: StudentSchema },
    { name: Fund.name, schema: FundSchema },
    { name: FundTransaction.name, schema: FundTransactionSchema },
    { name: FundRound.name, schema: FundRoundSchema },
    { name: FundPayment.name, schema: FundPaymentSchema },
  ])],
  exports: [MongooseModule],
})
export class DatabaseModule {}
