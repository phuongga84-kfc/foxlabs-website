import { IsEmail, IsString, Length, Matches } from 'class-validator';
export class CreateClassDto { @IsString() @Length(1, 100) name: string; }
export class InviteDto { @IsString() @Matches(/^[^\s@]+@[^\s@]+\.[^\s@]+$|^[a-zA-Z0-9._-]{3,30}$/) identifier: string; }
