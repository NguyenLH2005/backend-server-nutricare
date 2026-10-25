import { Injectable, UnauthorizedException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { OAuth2Client } from 'google-auth-library';
import { DatabaseService } from '../../database/database.service';

@Injectable()
export class AuthService {
  private readonly googleClient: OAuth2Client;
  private readonly googleClientId?: string;
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly configService: ConfigService,
    private readonly jwtService: JwtService,
    private readonly db: DatabaseService,
  ) {
    this.googleClientId = this.configService.get<string>('GOOGLE_CLIENT_ID');
    this.googleClient = new OAuth2Client(this.googleClientId);
  }

  async loginWithGoogle(idToken: string) {
    try {
      // Xác thực token với Google OAuth
      const ticket = await this.googleClient.verifyIdToken({
        idToken,
        audience: this.googleClientId || undefined,
      });

      const payload = ticket.getPayload();
      if (!payload) {
        throw new UnauthorizedException('Token Google không hợp lệ.');
      }

      const { sub: googleId, email, name, picture: avatarUrl } = payload;

      // Upsert vào bảng users trong Supabase PostgreSQL
      const query = `
        INSERT INTO users (google_id, email, name, avatar_url, updated_at)
        VALUES ($1, $2, $3, $4, NOW())
        ON CONFLICT (google_id) 
        DO UPDATE SET 
          email = EXCLUDED.email,
          name = EXCLUDED.name,
          avatar_url = EXCLUDED.avatar_url,
          updated_at = NOW()
        RETURNING id, google_id, email, name, avatar_url, created_at;
      `;

      const result = await this.db.query(query, [googleId, email, name, avatarUrl]);
      const user = result.rows[0];

      // Ký JWT session token
      const tokenPayload = { sub: user.id, email: user.email };
      const accessToken = this.jwtService.sign(tokenPayload);

      return {
        accessToken,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          avatarUrl: user.avatar_url,
        },
      };
    } catch (error: any) {
      const errMsg = error?.message || String(error);
      this.logger.error('Lỗi xác thực Google Token:', errMsg);
      throw new UnauthorizedException('Xác thực tài khoản Google thất bại: ' + errMsg);
    }
  }
}
