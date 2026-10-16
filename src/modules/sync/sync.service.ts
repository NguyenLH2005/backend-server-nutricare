import { Injectable, Logger } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';
import { SyncBackupDto } from './dto/sync-backup.dto';

@Injectable()
export class SyncService {
  private readonly logger = new Logger(SyncService.name);

  constructor(private readonly db: DatabaseService) {}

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
          updated_at
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7,
          $8, $9, $10, $11, $12,
          $13, $14, $15, $16,
          $17, $18, $19, $20,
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
          updated_at = NOW();
      `;

      await this.db.query(profileQuery, [
        userId, p.dob, p.weight, p.height, p.gender, p.activityFactor, p.goal,
        JSON.stringify(p.medicalConditions), p.medicalFlags, p.bmr, p.tdee, p.targetCalories,
        p.budgetProtein, p.budgetCarb, p.budgetFat, p.budgetFiber,
        p.ceilingSugar, p.ceilingSodium, p.ceilingSatFat, p.ceilingProteinKidney,
      ]);
    }

    // 2. Đồng bộ danh sách Scan History nếu có
    if (dto.scans && dto.scans.length > 0) {
      for (const scan of dto.scans) {
        try {
          // Kiểm tra xem món ăn với local_id này đã tồn tại trên Cloud của user chưa
          const checkQuery = `SELECT id FROM scan_history WHERE user_id = $1 AND local_id = $2;`;
          const checkRes = await this.db.query(checkQuery, [userId, scan.localId]);

          if (checkRes.rows.length > 0) {
            // Đã có -> Cập nhật (ví dụ trường hợp sửa khối lượng)
            const updateQuery = `
              UPDATE scan_history SET
                food_name = $1,
                weight = $2,
                nutrition_data = $3,
                main_group = $4,
                updated_at = NOW()
              WHERE user_id = $5 AND local_id = $6;
            `;
            await this.db.query(updateQuery, [
              scan.foodName,
              scan.weight,
              JSON.stringify(scan.nutritionData),
              scan.mainGroup,
              userId,
              scan.localId,
            ]);
          } else {
            // Chưa có -> Tạo mới
            const insertQuery = `
              INSERT INTO scan_history (
                user_id, local_id, food_name, weight, nutrition_data, main_group, created_at, updated_at
              ) VALUES ($1, $2, $3, $4, $5, $6, $7, NOW());
            `;
            await this.db.query(insertQuery, [
              userId,
              scan.localId,
              scan.foodName,
              scan.weight,
              JSON.stringify(scan.nutritionData),
              scan.mainGroup,
              scan.createdAt || new Date().toISOString(),
            ]);
          }

          syncedLocalIds.push(scan.localId);
        } catch (err) {
          this.logger.error(`Lỗi đồng bộ scan item local_id ${scan.localId}:`, err.message);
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
    // 1. Lấy Profile
    const profileRes = await this.db.query(
      `SELECT * FROM user_profiles WHERE user_id = $1;`,
      [userId],
    );

    // 2. Lấy Scan History
    const scansRes = await this.db.query(
      `SELECT local_id, food_name, weight, nutrition_data, main_group, created_at FROM scan_history WHERE user_id = $1 ORDER BY created_at DESC;`,
      [userId],
    );

    return {
      profile: profileRes.rows[0] || null,
      scans: scansRes.rows,
    };
  }
}
