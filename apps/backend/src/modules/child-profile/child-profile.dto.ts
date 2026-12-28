import { Equals, IsBoolean, IsIn, IsInt, IsString, Max, Min, MaxLength, MinLength } from 'class-validator';
import type { ChildProfileBand } from './child-profile.service.js';

export class CreateChildProfileDto {
  @IsString()
  @MinLength(1)
  @MaxLength(80)
  name!: string;

  @IsInt()
  @Min(1900)
  @Max(new Date().getFullYear() - 6)
  birthYear!: number;

  @IsString()
  @IsIn(['BAND_7_10', 'BAND_11_14', 'BAND_15_18'])
  band!: ChildProfileBand;

  @IsBoolean()
  @Equals(true)
  consentAccepted!: boolean;

  @IsString()
  @IsIn(['fa', 'en', 'ar', 'zh'])
  locale!: 'fa' | 'en' | 'ar' | 'zh';
}
