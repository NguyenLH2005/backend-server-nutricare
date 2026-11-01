import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Pool, QueryResult, QueryResultRow } from 'pg';

@Injectable()
export class DatabaseService implements OnModuleInit, OnModuleDestroy {
  private pool: Pool;
  private readonly logger = new Logger(DatabaseService.name);

  constructor(private readonly configService: ConfigService) {
    const connectionString = this.configService.get<string>('DATABASE_URL');
    this.pool = new Pool({
      connectionString,
      ssl: {
        rejectUnauthorized: false, // Yêu cầu đối với Supabase PostgreSQL
      },
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000,
    });
  }

  async onModuleInit() {
    try {
      const client = await this.pool.connect();
      this.logger.log(' Kết nối thành công tới Supabase PostgreSQL!');
      // Tự động kiểm tra và đảm bảo các cột mới tồn tại khớp với schema.sql
      await client.query(`
        ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS allergies JSONB DEFAULT '[]'::jsonb;
        ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS is_obesity_mode BOOLEAN DEFAULT FALSE;
        ALTER TABLE scan_history ADD COLUMN IF NOT EXISTS original_image_base64 TEXT;
        ALTER TABLE scan_history ADD COLUMN IF NOT EXISTS food_image_base64 TEXT;
        ALTER TABLE scan_history ADD COLUMN IF NOT EXISTS label_image_base64 TEXT;
        ALTER TABLE scan_history ADD COLUMN IF NOT EXISTS ai_suggestion TEXT;
        ALTER TABLE scan_history ADD COLUMN IF NOT EXISTS serving_units NUMERIC;
        ALTER TABLE scan_history ADD COLUMN IF NOT EXISTS consumption_ratio NUMERIC DEFAULT 1.0;
        ALTER TABLE scan_history ADD COLUMN IF NOT EXISTS log_date DATE;
      `);
      this.logger.log(' Đã đồng bộ cấu trúc bảng user_profiles và scan_history mới nhất.');
      client.release();
    } catch (error: any) {
      this.logger.error(' Lỗi kết nối Supabase PostgreSQL:', error?.message || String(error));
    }
  }

  async onModuleDestroy() {
    await this.pool.end();
  }

  async query<T extends QueryResultRow = any>(
    text: string,
    params?: any[],
  ): Promise<QueryResult<T>> {
    const start = Date.now();
    const compactSql = text.replace(/\s+/g, ' ').trim();
    try {
      const res = await this.pool.query<T>(text, params);
      const duration = Date.now() - start;
      this.logger.debug(`Executed query: { text: "${compactSql}", duration: "${duration}ms", rows: ${res.rowCount} }`);
      return res;
    } catch (error: any) {
      this.logger.error(`Query error: "${compactSql}"`, error?.stack || String(error));
      throw error;
    }
  }
}
