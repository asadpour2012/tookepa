import { IsArray, IsNumber, IsString, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

class AnswerDto {
  @IsString()
  itemId!: string;

  @IsNumber()
  valueNum!: number;
}

export class CalculateScoreDto {
  @IsString()
  assessmentId!: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AnswerDto)
  answers!: AnswerDto[];
}