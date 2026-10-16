import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { SuggestNutritionDto } from './dto/suggest-nutrition.dto';

@Injectable()
export class NutritionService {
  private genAI: GoogleGenerativeAI;
  private readonly logger = new Logger(NutritionService.name);

  constructor(private readonly configService: ConfigService) {
    const apiKey = this.configService.get<string>('GEMINI_API_KEY') || 'AQ.Ab8RN6JQjuhtUXT65lu4E-ZSH0q9BpCWUV-hKj826Xc1Fm_GAw';
    this.genAI = new GoogleGenerativeAI(apiKey);
  }

  async generateNutritionAdvice(dto: SuggestNutritionDto): Promise<{ suggestion: string; rawResponse?: string }> {
    try {
      const model = this.genAI.getGenerativeModel({
        model: 'gemini-3.5-flash-lite',
        generationConfig: {
          temperature: 0.6,
          maxOutputTokens: 500,
        },
      });

      // Giải mã medicalFlags
      const flags = dto.medicalFlags || '00000';
      const diseases: string[] = [];
      if (flags[0] === '1') diseases.push('Tiểu đường');
      if (flags[1] === '1') diseases.push('Huyết áp cao');
      if (flags[2] === '1') diseases.push('Mỡ máu / Tim mạch');
      if (flags[3] === '1') diseases.push('Gout');
      if (flags[4] === '1') diseases.push('Bệnh Thận');

      const diseaseText = diseases.length > 0 ? diseases.join(', ') : 'Không có';
      const warningText = dto.warnings && dto.warnings.length > 0 ? dto.warnings.join('\n') : 'Không có cảnh báo nghiêm trọng.';
      const missingGroupsText = dto.missingGroups.length > 0 ? dto.missingGroups.join(', ') : 'Đã cân đối';

      const prompt = `
Bạn là một Bác sĩ Dinh dưỡng chuyên môn cao, thân thiện và thấu hiểu.
Hãy viết một đoạn tư vấn dinh dưỡng ngắn gọn, súc tích (khoảng 3-4 câu) bằng tiếng Việt cho người dùng dựa trên các số liệu y khoa đã được tính toán dưới đây:

THÔNG TIN THỰC PHẨM VÀ NGƯỜI DÙNG:
- Thực phẩm: ${dto.foodName} (Cung cấp chủ yếu: ${dto.mainGroup})
- Bệnh lý người dùng: ${diseaseText}
- Khẩu phần định lượng đã tính chuẩn y khoa (BẮT BUỘC giữ nguyên con số này trong lời khuyên):
${dto.portionAdvice}
- Cảnh báo sức khỏe hiện tại: ${warningText}
- Các nhóm dưỡng chất còn thiếu cần bù đắp trong bữa ăn: ${missingGroupsText}

YÊU CẦU ĐẶC BIỆT KHI VIẾT:
1. Giọng văn ấm áp, khoa học, dễ hiểu.
2. BẮT BUỘC đưa ra lời khuyên khối lượng ăn dựa đúng theo số gram đã cho ở trên.
3. Với các nhóm chất còn thiếu (${missingGroupsText}), hãy chủ động gợi ý 1-2 món ăn kèm tươi sống, lành mạnh, ngon miệng và TUYỆT ĐỐI NÉ BỆNH (ví dụ: nếu có bệnh Gout không gợi ý thịt đỏ/hải sản; nếu có Tiểu đường không gợi ý trái cây nhiều đường/cơm trắng; nếu có Bệnh Thận không gợi ý hoa quả giàu kali).
4. Không dùng markdown quá phức tạp, giữ độ dài vừa phải để hiển thị đẹp mắt trên màn hình ứng dụng di động.
`;

      const result = await model.generateContent(prompt);
      const text = result.response.text().trim();
      return { suggestion: text };
    } catch (error) {
      this.logger.error('Lỗi khi gọi Google Gemini API:', error.message);
      throw error;
    }
  }
}
