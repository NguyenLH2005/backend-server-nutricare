import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';
import { SyncBackupDto } from './dto/sync-backup.dto';

@Injectable()
export class SyncService implements OnModuleInit {
  private readonly logger = new Logger(SyncService.name);

  constructor(private readonly db: DatabaseService) {}

  async onModuleInit() {
    try {
      await this.db.query(
        'ALTER TABLE scan_history ADD COLUMN IF NOT EXISTS cooking_method VARCHAR(50);',
      );
    } catch (error: any) {
      this.logger.warn(
        `Không thể tự động kiểm tra cột cooking_method: ${error?.message || String(error)}`,
      );
    }
  }

  async backupData(userId: string, dto: SyncBackupDto) {
    const syncedLocalIds: number[] = [];

    // 1. Đồng bộ / Lưu Profile nếu có
    if (dto.profile) {
      const p = dto.profile;
      const profileQuery = `
        INSERT INTO user_profiles (
          user_id, dob, weight, height, gender, activity_factor, goal,
          medical_conditions, medical_flags, bmr, tdee, target_calories,
          budget_protein, budget_carb, budget_fat, budget_fiber,
          ceiling_sugar, ceiling_sodium, ceiling_sat_fat, ceiling_protein_kidney,
          allergies, is_obesity_mode,
          updated_at
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7,
          $8::jsonb, $9, $10, $11, $12,
          $13, $14, $15, $16,
          $17, $18, $19, $20,
          $21::jsonb, $22,
          NOW()
        )
        ON CONFLICT (user_id) DO UPDATE SET
          dob = EXCLUDED.dob,
          weight = EXCLUDED.weight,
          height = EXCLUDED.height,
          gender = EXCLUDED.gender,
          activity_factor = EXCLUDED.activity_factor,
          goal = EXCLUDED.goal,
          medical_conditions = EXCLUDED.medical_conditions,
          medical_flags = EXCLUDED.medical_flags,
          bmr = EXCLUDED.bmr,
          tdee = EXCLUDED.tdee,
          target_calories = EXCLUDED.target_calories,
          budget_protein = EXCLUDED.budget_protein,
          budget_carb = EXCLUDED.budget_carb,
          budget_fat = EXCLUDED.budget_fat,
          budget_fiber = EXCLUDED.budget_fiber,
          ceiling_sugar = EXCLUDED.ceiling_sugar,
          ceiling_sodium = EXCLUDED.ceiling_sodium,
          ceiling_sat_fat = EXCLUDED.ceiling_sat_fat,
          ceiling_protein_kidney = EXCLUDED.ceiling_protein_kidney,
          allergies = EXCLUDED.allergies,
          is_obesity_mode = EXCLUDED.is_obesity_mode,
          updated_at = NOW();
      `;

      await this.db.query(profileQuery, [
        userId, p.dob, p.weight, p.height, p.gender, p.activityFactor, p.goal,
        JSON.stringify(p.medicalConditions || []), p.medicalFlags || '',
        p.bmr ?? 0, p.tdee ?? 0, p.targetCalories ?? 0,
        p.budgetProtein ?? 0, p.budgetCarb ?? 0, p.budgetFat ?? 0, p.budgetFiber ?? 0,
        p.ceilingSugar ?? 0, p.ceilingSodium ?? 0, p.ceilingSatFat ?? 0, p.ceilingProteinKidney ?? -1,
        JSON.stringify(p.allergies || []), !!p.isObesityMode,
      ]);
    }

    // 2. Đồng bộ danh sách Scan History nếu có
    if (dto.scans && dto.scans.length > 0) {
      for (const scan of dto.scans) {
        try {
          const nutritionJson = JSON.stringify(scan.nutritionData);
          const origB64 = scan.originalImageBase64 || null;
          const foodB64 = scan.foodImageBase64 || null;
          const labelB64 = scan.labelImageBase64 || null;
          const aiSuggestion = scan.aiSuggestion || null;

          // Kiểm tra xem món ăn với local_id này đã tồn tại trên Cloud của user chưa
          const checkQuery = `SELECT id FROM scan_history WHERE user_id = $1 AND local_id = $2;`;
          const checkRes = await this.db.query(checkQuery, [userId, scan.localId]);

          if (checkRes.rows.length > 0) {
            // Đã có -> Cập nhật (ví dụ trường hợp sửa khối lượng, bổ sung ảnh, cập nhật gợi ý AI)
            const updateQuery = `
              UPDATE scan_history SET
                food_name = $1,
                weight = $2,
                nutrition_data = $3::jsonb,
                main_group = $4,
                original_image_base64 = COALESCE($5, scan_history.original_image_base64),
                food_image_base64 = COALESCE($6, scan_history.food_image_base64),
                label_image_base64 = COALESCE($7, scan_history.label_image_base64),
                ai_suggestion = COALESCE($8, scan_history.ai_suggestion),
                serving_units = COALESCE($9, scan_history.serving_units),
                consumption_ratio = COALESCE($10, scan_history.consumption_ratio),
                log_date = COALESCE($11, scan_history.log_date),
                is_in_menu = COALESCE($12, scan_history.is_in_menu),
                cooking_method = COALESCE($13, scan_history.cooking_method),
                updated_at = NOW()
              WHERE user_id = $14 AND local_id = $15;
            `;
            await this.db.query(updateQuery, [
              scan.foodName,
              scan.weight,
              nutritionJson,
              scan.mainGroup,
              origB64,
              foodB64,
              labelB64,
              aiSuggestion,
              scan.servingUnits ?? null,
              scan.consumptionRatio ?? 1.0,
              scan.logDate ?? null,
              scan.isInMenu ?? null,
              scan.cookingMethod ?? null,
              userId,
              scan.localId,
            ]);
          } else {
            // Chưa có -> Tạo mới
            const effectiveLogDate = scan.logDate || (scan.createdAt ? scan.createdAt.substring(0, 10) : new Date().toISOString().substring(0, 10));
            const insertQuery = `
              INSERT INTO scan_history (
                user_id, local_id, food_name, weight, nutrition_data, main_group,
                original_image_base64, food_image_base64, label_image_base64, ai_suggestion,
                serving_units, consumption_ratio, log_date, is_in_menu, cooking_method,
                created_at, updated_at
              ) VALUES ($1, $2, $3, $4, $5::jsonb, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, NOW());
            `;
            await this.db.query(insertQuery, [
              userId,
              scan.localId,
              scan.foodName,
              scan.weight,
              nutritionJson,
              scan.mainGroup,
              origB64,
              foodB64,
              labelB64,
              aiSuggestion,
              scan.servingUnits ?? null,
              scan.consumptionRatio ?? 1.0,
              effectiveLogDate,
              scan.isInMenu ?? false,
              scan.cookingMethod ?? null,
              scan.createdAt || new Date().toISOString(),
            ]);
          }

          syncedLocalIds.push(scan.localId);
        } catch (err: any) {
          this.logger.error(`Lỗi đồng bộ scan item local_id ${scan.localId}:`, err?.message || String(err));
        }
      }
    }

    return {
      success: true,
      profileSynced: !!dto.profile,
      syncedLocalIds,
    };
  }

  async restoreData(userId: string) {
    // 1. Lấy Profile (cast numeric fields to float để node-postgres trả về native number)
    const profileRes = await this.db.query(
      `SELECT 
        user_id, dob, 
        weight::float AS weight, height::float AS height, gender, 
        activity_factor::float AS activity_factor, goal,
        medical_conditions, medical_flags, 
        bmr::float AS bmr, tdee::float AS tdee, target_calories::float AS target_calories,
        budget_protein::float AS budget_protein, budget_carb::float AS budget_carb, 
        budget_fat::float AS budget_fat, budget_fiber::float AS budget_fiber,
        ceiling_sugar::float AS ceiling_sugar, ceiling_sodium::float AS ceiling_sodium, 
        ceiling_sat_fat::float AS ceiling_sat_fat, ceiling_protein_kidney::float AS ceiling_protein_kidney,
        allergies, is_obesity_mode,
        updated_at
      FROM user_profiles WHERE user_id = $1;`,
      [userId],
    );

    // 2. Lấy Scan History (bao gồm cả ảnh nén base64, gợi ý AI và trường khẩu phần chuẩn)
    const scansRes = await this.db.query(
      `SELECT 
        local_id, food_name, weight::float AS weight, nutrition_data, main_group, 
        original_image_base64, food_image_base64, label_image_base64, ai_suggestion,
        serving_units::float AS serving_units,
        consumption_ratio::float AS consumption_ratio,
        log_date::text AS log_date,
        COALESCE(is_in_menu, TRUE) AS is_in_menu,
        cooking_method,
        created_at 
      FROM scan_history 
      WHERE user_id = $1 
      ORDER BY created_at DESC;`,
      [userId],
    );

    return {
      profile: profileRes.rows[0] || null,
      scans: scansRes.rows,
    };
  }
}
