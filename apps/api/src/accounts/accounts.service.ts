import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { User, UserDocument } from '../schemas/user.schema';
import { ClassRoom, ClassDocument } from '../schemas/class.schema';
@Injectable()
export class AccountsService {
  constructor(@InjectModel(User.name) private users: Model<UserDocument>, @InjectModel(ClassRoom.name) private classes: Model<ClassDocument>) {}
  async listBcs() { return (await this.users.find({ role: 'BCS' }).select('fullName username email').sort({ username: 1 }).lean()).map(user => ({ id: String(user._id), fullName: (user as any).fullName || user.username, username: user.username, email: user.email })); }
  async removeBcs(id: string) {
    if (!Types.ObjectId.isValid(id)) throw new NotFoundException('Không tìm thấy tài khoản BCS.');
    const result = await this.users.deleteOne({ _id: id, role: 'BCS' });
    if (!result.deletedCount) throw new NotFoundException('Không tìm thấy tài khoản BCS.');
    await this.classes.updateMany({ memberIds: new Types.ObjectId(id) }, { $pull: { memberIds: new Types.ObjectId(id) } });
    return { message: 'Đã xóa tài khoản BCS và gỡ khỏi các lớp.' };
  }
}
