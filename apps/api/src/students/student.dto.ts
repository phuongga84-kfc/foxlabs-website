import { Transform } from 'class-transformer';
import { IsDateString, IsOptional, IsString, Length, MaxLength } from 'class-validator';
export class StudentDto {
  @IsString() @Length(1, 50) studentCode: string;
  @IsString() @Length(1, 160) fullName: string;
  @IsDateString() dateOfBirth: string;
  @Transform(({ value }) => value === '' ? null : value) @IsOptional() @IsString() @MaxLength(250) address?: string;
  @Transform(({ value }) => value === '' ? null : value) @IsOptional() @IsString() @MaxLength(30) phone?: string;
  @Transform(({ value }) => value === '' ? null : value) @IsOptional() @IsString() @MaxLength(254) email?: string;
  @Transform(({ value }) => value === '' ? null : value) @IsOptional() @IsString() @MaxLength(80) gender?: string;
  @Transform(({ value }) => value === '' ? null : value) @IsOptional() @IsString() @MaxLength(80) ethnicity?: string;
  @Transform(({ value }) => value === '' ? null : value) @IsOptional() @IsString() @MaxLength(80) position?: string;
}
