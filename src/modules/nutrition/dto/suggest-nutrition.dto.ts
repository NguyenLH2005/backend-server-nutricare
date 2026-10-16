import { IsArray, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class SuggestNutritionDto {
  @IsString()
  @IsNotEmpty()
  foodName: string;

  @IsString()
  @IsNotEmpty()
  mainGroup: string;

  @IsString()
  @IsNotEmpty()
  portionAdvice: string;

  @IsArray()
  @IsString({ each: true })
  missingGroups: string[];

  @IsString()
  @IsNotEmpty()
  medicalFlags: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  warnings?: string[];
}
