import { Global, Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { User, UserSchema } from '../schemas/user.schema';
import { ClassRoom, ClassRoomSchema } from '../schemas/class.schema';
import { Student, StudentSchema } from '../schemas/student.schema';

@Global()
@Module({
  imports: [MongooseModule.forFeature([
    { name: User.name, schema: UserSchema },
    { name: ClassRoom.name, schema: ClassRoomSchema },
    { name: Student.name, schema: StudentSchema },
  ])],
  exports: [MongooseModule],
})
export class DatabaseModule {}
