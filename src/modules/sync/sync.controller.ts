import { Controller, Post, Get, Body, UseGuards, Req, HttpCode, HttpStatus } from '@nestjs/common';
import { SyncService } from './sync.service';
import { SyncBackupDto } from './dto/sync-backup.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';

@Controller('sync')
@UseGuards(JwtAuthGuard)
export class SyncController {
  constructor(private readonly syncService: SyncService) {}

  @Post('backup')
  @HttpCode(HttpStatus.OK)
  async backup(@Req() req: any, @Body() dto: SyncBackupDto) {
    const userId = req.user.id;
    const result = await this.syncService.backupData(userId, dto);
    return {
      success: true,
      data: result,
    };
  }

  @Get('restore')
  async restore(@Req() req: any) {
    const userId = req.user.id;
    const result = await this.syncService.restoreData(userId);
    return {
      success: true,
      data: result,
    };
  }
}
