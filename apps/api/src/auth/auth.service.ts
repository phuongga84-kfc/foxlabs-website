import { BadRequestException, ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { JwtService } from '@nestjs/jwt';
import { Model } from 'mongoose';
import * as bcrypt from 'bcryptjs';
import { User, UserDocument } from '../schemas/user.schema';
import { ChangePasswordDto, LoginDto, RegisterDto, UpdateProfileDto } from './auth.dto';

@Injectable()
export class AuthService {
  constructor(@InjectModel(User.name) private users: Model<UserDocument>, private jwt: JwtService) {}
  async register(dto: RegisterDto) {
    const fullName = dto.fullName.trim(); const username = dto.username.trim().toLowerCase(); const email = dto.email.trim().toLowerCase();
    if (await this.users.exists({ $or: [{ username }, { email }] })) throw new ConflictException('Username hoặc email đã được sử dụng.');
    try {
      const user = await this.users.create({ fullName, username, email, passwordHash: await bcrypt.hash(dto.password, 12), role: 'BCS' });
      return this.session(user);
    } catch (error: any) {
      if (error?.code === 11000) throw new ConflictException('Username hoặc email đã được sử dụng.');
      throw error;
    }
  }
  async login(dto: LoginDto) {
    const user = await this.users.findOne({ $or: [{ username: dto.login.trim().toLowerCase() }, { email: dto.login.trim().toLowerCase() }] }).select('+passwordHash');
    if (!user || !(await bcrypt.compare(dto.password, user.passwordHash))) throw new UnauthorizedException('Thông tin đăng nhập không đúng.');
    return this.session(user);
  }
  async updateProfile(userId: string, dto: UpdateProfileDto) {
    const user = await this.users.findById(userId).select('+passwordHash');
    if (!user) throw new UnauthorizedException('Phiên đăng nhập không hợp lệ.');
    if (!(await bcrypt.compare(dto.currentPassword, user.passwordHash))) throw new UnauthorizedException('Mật khẩu hiện tại không đúng.');
    const fullName = dto.fullName.trim(); const email = dto.email.trim().toLowerCase();
    if (await this.users.exists({ _id: { $ne: user._id }, email })) throw new ConflictException('Email đã được tài khoản khác sử dụng.');
    user.fullName = fullName; user.email = email; await user.save();
    return { id: user.id, fullName, username: user.username, email, role: user.role };
  }
  async changePassword(userId: string, dto: ChangePasswordDto) {
    const user = await this.users.findById(userId).select('+passwordHash');
    if (!user) throw new UnauthorizedException('Phiên đăng nhập không hợp lệ.');
    if (!(await bcrypt.compare(dto.currentPassword, user.passwordHash))) throw new UnauthorizedException('Mật khẩu hiện tại không đúng.');
    if (dto.newPassword !== dto.confirmPassword) throw new BadRequestException('Mật khẩu mới xác nhận không khớp.');
    user.passwordHash = await bcrypt.hash(dto.newPassword, 12); await user.save();
    return { message: 'Đã đổi mật khẩu.' };
  }
  private async session(user: UserDocument) {
    const fullName = user.fullName?.trim() || user.username;
    const payload = { sub: user.id, username: user.username, fullName, role: user.role };
    return { accessToken: await this.jwt.signAsync(payload), user: { id: user.id, fullName, username: user.username, email: user.email, role: user.role } };
  }
}
