import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ClassRoom, ClassDocument } from '../schemas/class.schema';
import { Student, StudentDocument } from '../schemas/student.schema';
import { User, UserDocument } from '../schemas/user.schema';

@Injectable()
export class ClassesService {
  constructor(@InjectModel(ClassRoom.name) private classes: Model<ClassDocument>, @InjectModel(Student.name) private students: Model<StudentDocument>, @InjectModel(User.name) private users: Model<UserDocument>) {}
  async list(user: any) {
    const userId = new Types.ObjectId(user.sub);
    const filter = user.role === 'ADMIN' ? {} : { $or: [{ memberIds: userId }, { createdBy: userId }] };
    const classes = await this.classes.find(filter).populate('memberIds', 'username email role').sort({ name: 1 }).lean();
    const counts = await this.students.aggregate([{ $match: { classId: { $in: classes.map((c: any) => c._id) } } }, { $group: { _id: '$classId', count: { $sum: 1 } } }]);
    const countMap = new Map(counts.map((row: any) => [String(row._id), row.count]));
    return classes.map((c: any) => ({ ...c, memberIds: (c.memberIds ?? []).filter((member: any) => member?.role === 'BCS'), studentCount: countMap.get(String(c._id)) ?? 0 }));
  }
  async create(name: string, user: any) { return this.classes.create({ name: name.trim(), createdBy: user.sub, memberIds: [user.sub] }); }
  async assertAccess(classId: string, user: any) {
    if (!Types.ObjectId.isValid(classId)) throw new NotFoundException('Không tìm thấy lớp.');
    const classroom = await this.classes.findById(classId);
    if (!classroom) throw new NotFoundException('Không tìm thấy lớp.');
    const isMember = (classroom.memberIds ?? []).some(id => String(id) === user.sub);
    const isCreator = String(classroom.createdBy) === user.sub;
    if (user.role !== 'ADMIN' && !isMember && !isCreator) throw new ForbiddenException('Bạn không thuộc lớp này.');
    return classroom;
  }
  async invite(classId: string, identifier: string, user: any) {
    const classroom = await this.assertAccess(classId, user);
    const invited = await this.users.findOne({ $or: [{ username: identifier.toLowerCase() }, { email: identifier.toLowerCase() }], role: 'BCS' });
    if (!invited) throw new NotFoundException('Không tìm thấy tài khoản BCS đã đăng ký.');
    classroom.memberIds ??= [];
    if (!classroom.memberIds.some(id => String(id) === invited.id)) { classroom.memberIds.push(invited._id as any); await classroom.save(); }
    return { message: 'Đã thêm BCS vào lớp.', member: { id: invited.id, username: invited.username, email: invited.email } };
  }
  async removeMember(classId: string, memberId: string) {
    if (!Types.ObjectId.isValid(classId) || !Types.ObjectId.isValid(memberId)) throw new NotFoundException('Không tìm thấy lớp hoặc tài khoản BCS.');
    const classroom = await this.classes.findById(classId);
    if (!classroom) throw new NotFoundException('Không tìm thấy lớp.');
    const member = await this.users.findOne({ _id: memberId, role: 'BCS' });
    if (!member) throw new NotFoundException('Không tìm thấy tài khoản BCS trong lớp.');
    const isMember = (classroom.memberIds ?? []).some(id => String(id) === memberId);
    if (!isMember) throw new NotFoundException('BCS này không thuộc lớp.');
    classroom.memberIds = (classroom.memberIds ?? []).filter(id => String(id) !== memberId);
    await classroom.save();
    return { message: 'Đã gỡ BCS khỏi lớp.' };
  }
  async remove(classId: string, user: any) {
    const classroom = await this.assertAccess(classId, user);
    await this.students.deleteMany({ classId: classroom._id });
    await classroom.deleteOne();
    return { message: 'Đã xóa lớp và danh sách sinh viên.' };
  }
}
