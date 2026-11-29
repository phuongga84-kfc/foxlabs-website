import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './jwt-auth.guard';

const jwtSecret = process.env.JWT_SECRET || (process.env.NODE_ENV === 'production' ? undefined : 'local-development-secret-change-before-deploy');
if (!jwtSecret) throw new Error('JWT_SECRET phải được cấu hình trước khi chạy production.');

@Module({
  imports: [JwtModule.register({ secret: jwtSecret, signOptions: { expiresIn: process.env.JWT_EXPIRES_IN || '1d' } })],
  controllers: [AuthController], providers: [AuthService, JwtAuthGuard], exports: [JwtAuthGuard, JwtModule],
})
export class AuthModule {}
