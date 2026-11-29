import { IsEmail, IsString, Length, Matches, MinLength } from 'class-validator';
export class RegisterDto {
  @IsString() @Length(1, 160) @Matches(/\S/) fullName: string;
  @IsString() @Matches(/^[a-zA-Z0-9._-]{3,30}$/) username: string;
  @IsEmail() @Length(3, 254) email: string;
  @IsString() @MinLength(10) @Length(10, 128) password: string;
}
export class LoginDto {
  @IsString() @Length(3, 254) login: string;
  @IsString() @MinLength(1) @Length(1, 128) password: string;
}
export class UpdateProfileDto {
  @IsString() @Length(1, 160) @Matches(/\S/) fullName: string;
  @IsEmail() @Length(3, 254) email: string;
  @IsString() @MinLength(1) @Length(1, 128) currentPassword: string;
}
export class ChangePasswordDto {
  @IsString() @MinLength(1) @Length(1, 128) currentPassword: string;
  @IsString() @MinLength(10) @Length(10, 128) newPassword: string;
  @IsString() @MinLength(10) @Length(10, 128) confirmPassword: string;
}
