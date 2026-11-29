import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { DatabaseModule } from './database/database.module';
import { AuthModule } from './auth/auth.module';
import { ClassesModule } from './classes/classes.module';
import { StudentsModule } from './students/students.module';
import { AccountsModule } from './accounts/accounts.module';
import { FundsModule } from './funds/funds.module';

@Module({
  imports: [
    MongooseModule.forRootAsync({ useFactory: () => {
      const uri = process.env.MONGODB_URI;
      if (!uri) throw new Error('MONGODB_URI chưa được cấu hình.');
      const auth = process.env.MONGODB_USERNAME ? { auth: { username: process.env.MONGODB_USERNAME, password: process.env.MONGODB_PASSWORD ?? '' }, authSource: 'admin' } : {};
      return { uri, dbName: process.env.MONGODB_DATABASE || 'foxlabs', ...auth };
    } }),
    DatabaseModule,
    AuthModule, ClassesModule, StudentsModule, AccountsModule, FundsModule,
  ],
})
export class AppModule {}
