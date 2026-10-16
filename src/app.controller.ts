import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get('health')
  getHealth() {
    return this.appService.getHealth();
  }

  @Get()
  getRoot() {
    return {
      status: 'online',
      message: 'NutriCare Backend API is running successfully!',
      version: '1.0.0',
      health: '/api/health',
    };
  }
}
