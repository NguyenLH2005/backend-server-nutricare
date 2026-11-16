import { IsArray, IsBoolean, IsDefined, IsNumber, IsOptional, IsString, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

export class ScanSyncItemDto {
  @IsNumber()
  localId: number;

  @IsString()
  foodName: string;

  @IsNumber()
  @IsOptional()
  weight?: number;

  @IsNumber()
  @IsOptional()
  servingUnits?: number;

  @IsNumber()
  @IsOptional()
  consumptionRatio?: number;

  @IsString()
  @IsOptional()
  logDate?: string;

  @IsBoolean()
  @IsOptional()
  isInMenu?: boolean;

  @IsString()
  @IsOptional()
  cookingMethod?: string;

  @IsDefined()
  nutritionData: any;

  @IsString()
  mainGroup: string;

  @IsString()
  @IsOptional()
  originalImageBase64?: string;

  @IsString()
  @IsOptional()
  foodImageBase64?: string;

  @IsString()
  @IsOptional()
  labelImageBase64?: string;

  @IsString()
  @IsOptional()
  aiSuggestion?: string;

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

  @IsArray()
  @IsOptional()
  allergies?: string[];

  @IsBoolean()
  @IsOptional()
  isObesityMode?: boolean;

  @IsNumber()
  @IsOptional()
  bmr?: number;

  @IsNumber()
  @IsOptional()
  tdee?: number;

  @IsNumber()
  @IsOptional()
  targetCalories?: number;

  @IsNumber()
  @IsOptional()
  budgetProtein?: number;

  @IsNumber()
  @IsOptional()
  budgetCarb?: number;

  @IsNumber()
  @IsOptional()
  budgetFat?: number;

  @IsNumber()
  @IsOptional()
  budgetFiber?: number;

  @IsNumber()
  @IsOptional()
  ceilingSugar?: number;

  @IsNumber()
  @IsOptional()
  ceilingSodium?: number;

  @IsNumber()
  @IsOptional()
  ceilingSatFat?: number;

  @IsNumber()
  @IsOptional()
  ceilingProteinKidney?: number;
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
