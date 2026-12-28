import { IsBoolean, IsIn, IsOptional, IsString } from 'class-validator';

export type AssessmentBand = 'BAND_7_10' | 'BAND_11_14' | 'BAND_15_18';

export class StartAssessmentDto {
  @IsString()
  @IsIn(['BAND_7_10', 'BAND_11_14', 'BAND_15_18'], {
    message: 'band باید یکی از BAND_7_10، BAND_11_14 یا BAND_15_18 باشد',
  })
  band!: AssessmentBand;

  @IsOptional()
  @IsBoolean()
  newAttempt?: boolean;
}