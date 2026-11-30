import { Type } from 'class-transformer';
import { IsBoolean, IsDateString, IsIn, IsInt, IsString, Length, Matches, Max, Min } from 'class-validator';

export class CreateFundDto {
  @IsString() @Length(1, 100) @Matches(/\S/) name: string;
}
export class CreateTransactionDto {
  @IsIn(['INCOME', 'EXPENSE']) type: 'INCOME' | 'EXPENSE';
  @Type(() => Number) @IsInt() @Min(1) @Max(1000000000000) amount: number;
  @IsString() @Length(1, 250) @Matches(/\S/) description: string;
  @IsDateString() occurredAt: string;
}
export class CreateRoundDto {
  @IsString() @Length(1, 120) @Matches(/\S/) name: string;
  @Type(() => Number) @IsInt() @Min(1) @Max(1000000000000) amount: number;
}
export class UpdateTransactionDto extends CreateTransactionDto {
  @IsInt() @Min(0) @Max(Number.MAX_SAFE_INTEGER) revision: number;
}
export class DeleteTransactionDto {
  @IsInt() @Min(0) @Max(Number.MAX_SAFE_INTEGER) revision: number;
}
export class UpdatePaymentDto {
  @IsBoolean() paid: boolean;
}
