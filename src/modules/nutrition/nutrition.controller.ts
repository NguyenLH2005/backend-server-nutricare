import { Controller, Post, Body, HttpCode, HttpStatus } from '@nestjs/common';
import { NutritionService } from './nutrition.service';
import { SuggestNutritionDto } from './dto/suggest-nutrition.dto';

@Controller('nutrition')
export class NutritionController {
  constructor(private readonly nutritionService: NutritionService) {}

  @Post('suggest')
  @HttpCode(HttpStatus.OK)
  async getSuggestion(@Body() dto: SuggestNutritionDto) {
    const data = await this.nutritionService.generateNutritionAdvice(dto);
    return {
      success: true,
      data,
    };
  }
}
