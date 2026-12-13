import { IsInt, IsString, Max, Min } from 'class-validator';

export class SubmitAnswerDto {
  @IsString()
  itemId!: string;

  @IsInt()
  @Min(1)
  @Max(5)
  valueNum!: number;
}