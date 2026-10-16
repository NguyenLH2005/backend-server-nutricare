import { IsArray, IsNumber, IsObject, IsOptional, IsString, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

export class ScanSyncItemDto {
  @IsNumber()
  localId: number;

  @IsString()
  foodName: string;

  @IsNumber()
  @IsOptional()
  weight?: number;

  @IsObject()
  nutritionData: Record<string, any>;

  @IsString()
  mainGroup: string;

  @IsString()
  @IsOptional()
  createdAt?: string;
}

export class ProfileSyncDto {
  @IsString()
  dob: string;

  @IsNumber()
  weight: number;

  @IsNumber()
  height: number;

  @IsString()
  gender: string;

  @IsNumber()
  activityFactor: number;

  @IsString()
  goal: string;

  @IsArray()
  medicalConditions: string[];

  @IsString()
  medicalFlags: string;

  @IsNumber()
  bmr: number;

  @IsNumber()
  tdee: number;

  @IsNumber()
  targetCalories: number;

  @IsNumber()
  budgetProtein: number;

  @IsNumber()
  budgetCarb: number;

  @IsNumber()
  budgetFat: number;

  @IsNumber()
  budgetFiber: number;

  @IsNumber()
  ceilingSugar: number;

  @IsNumber()
  ceilingSodium: number;

  @IsNumber()
  ceilingSatFat: number;

  @IsNumber()
  ceilingProteinKidney: number;
}

export class SyncBackupDto {
  @IsOptional()
  @ValidateNested()
  @Type(() => ProfileSyncDto)
  profile?: ProfileSyncDto;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ScanSyncItemDto)
  scans?: ScanSyncItemDto[];
}
