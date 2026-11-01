import { IsArray, IsOptional, IsNotEmpty, IsNumber, IsObject, IsString, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

export class UserDto {
  @IsArray()
  @IsString({ each: true })
  medicalConditions: string[];

  @IsArray()
  @IsString({ each: true })
  allergies: string[];
}

export class MainGroupPercentDto {
  @IsString()
  group: string;

  @IsNumber()
  percent: number;
}

export class DiseaseImpactDto {
  @IsString()
  disease: string;

  @IsString()
  nutrient: string;

  @IsNumber()
  percentCeiling: number;
}

export class Metrics100gDto {
  @IsNumber()
  caloriesPercent: number;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => MainGroupPercentDto)
  mainGroupsPercent: MainGroupPercentDto[];

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => DiseaseImpactDto)
  diseaseImpact: DiseaseImpactDto[];
}

export class SuggestedSupplementDto {
  @IsString()
  group: string;

  @IsString()
  recommendation: string;
}

export class FoodDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsNumber()
  holdingWeight_g: number;

  @IsArray()
  @IsString({ each: true })
  mainGroups: string[];

  @IsArray()
  @IsString({ each: true })
  missingGroups: string[];

  @IsObject()
  @ValidateNested()
  @Type(() => Metrics100gDto)
  metrics100g: Metrics100gDto;

  @IsArray()
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => SuggestedSupplementDto)
  suggestedSupplements?: SuggestedSupplementDto[];
}

export class SuggestNutritionDto {
  @IsObject()
  @ValidateNested()
  @Type(() => UserDto)
  user: UserDto;

  @IsObject()
  @ValidateNested()
  @Type(() => FoodDto)
  food: FoodDto;
}
