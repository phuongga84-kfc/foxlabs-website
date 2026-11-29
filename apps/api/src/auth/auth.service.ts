import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { JwtService } from '@nestjs/jwt';
import { Model } from 'mongoose';
import * as bcrypt from 'bcryptjs';
import { User, UserDocument } from '../schemas/user.schema';
import { LoginDto, RegisterDto } from './auth.dto';

@Injectable()
export class AuthService {
  constructor(@InjectModel(User.name) private users: Model<UserDocument>, private jwt: JwtService) {}
  async register(dto: RegisterDto) {
    const username = dto.username.trim().toLowerCase(); const email = dto.email.trim().toLowerCase();
    if (await this.users.exists({ $or: [{ username }, { email }] })) throw new ConflictException('Username hoặc email đã được sử dụng.');
    try {
      const user = await this.users.create({ username, email, passwordHash: await bcrypt.hash(dto.password, 12), role: 'BCS' });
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
  private async session(user: UserDocument) {
    const payload = { sub: user.id, username: user.username, role: user.role };
    return { accessToken: await this.jwt.signAsync(payload), user: { id: user.id, username: user.username, email: user.email, role: user.role } };
  }
}
