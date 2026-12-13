import { IsIn, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class CreateInviteDto {
  @IsIn(['PARENT', 'SCHOOL'])
  role!: 'PARENT' | 'SCHOOL';

  @IsString()
  @MinLength(2)
  @MaxLength(80)
  name!: string;

  @IsString()
  @Matches(/^09[0-9]{9}$/, { message: 'شماره موبایل معتبر نیست (09xxxxxxxxx)' })
  phone!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}