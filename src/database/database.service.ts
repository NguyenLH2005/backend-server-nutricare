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
      // Tự động kiểm tra và đảm bảo các cột mới tồn tại
      await client.query(`
        ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS allergies JSONB DEFAULT '[]'::jsonb;
        ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS is_obesity_mode BOOLEAN DEFAULT FALSE;
      `);
      this.logger.log(' Đã đảm bảo cấu trúc bảng user_profiles (allergies, is_obesity_mode) mới nhất.');
      client.release();
    } catch (error) {
      this.logger.error(' Lỗi kết nối Supabase PostgreSQL:', error.message);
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
    try {
      const res = await this.pool.query<T>(text, params);
      const duration = Date.now() - start;
      this.logger.debug(`Executed query: { text: "${text}", duration: "${duration}ms", rows: ${res.rowCount} }`);
      return res;
    } catch (error) {
      this.logger.error(`Query error: "${text}"`, error.stack);
      throw error;
    }
  }
}
