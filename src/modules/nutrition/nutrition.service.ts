import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { SuggestNutritionDto } from "./dto/suggest-nutrition.dto";

@Injectable()
export class NutritionService {
    private genAI: GoogleGenerativeAI;
    private readonly logger = new Logger(NutritionService.name);

    constructor(private readonly configService: ConfigService) {
        const apiKey =
            this.configService.get<string>("GEMINI_API_KEY") ||
            "AQ.Ab8RN6JQjuhtUXT65lu4E-ZSH0q9BpCWUV-hKj826Xc1Fm_GAw";
        this.genAI = new GoogleGenerativeAI(apiKey);
    }

    async generateNutritionAdvice(
        dto: SuggestNutritionDto,
    ): Promise<{ suggestion: string; rawResponse?: string }> {
        try {
            const model = this.genAI.getGenerativeModel({
                model: "gemini-3.5-flash-lite",
                generationConfig: {
                    temperature: 0.5,
                    maxOutputTokens: 600,
                },
            });

            const inputJsonStr = JSON.stringify(dto, null, 2);

            const prompt = `
Hãy đóng vai trò là Bác sĩ Dinh dưỡng.
CHỈ tư vấn NGUYÊN LIỆU NẤU ĂN TƯƠI SỐNG (Raw ingredients), TUYỆT ĐỐI KHÔNG CÓ MÓN ĂN NẤU CHÍN. Bạn phải dùng từ "thực phẩm" hoặc "nguyên liệu", không dùng từ "món ăn" và không gợi ý món đã nấu chín.

Dưới đây là dữ liệu JSON hồ sơ người dùng và nguyên liệu:
\`\`\`json
${inputJsonStr}
\`\`\`

HÃY VIẾT MỘT ĐOẠN TƯ VẤN NGẮN GỌN (3-4 CÂU TIẾNG VIỆT, LIỀN MẠCH, TỰ NHIÊN) TUÂN THỦ CẤU TRÚC SAU:

1. VẾ 1: "[Tên thực phẩm] là thực phẩm cung cấp chủ yếu [mainGroups].... Trong đó, 100g [Tên thực phẩm] chiếm [caloriesPercent]% lượng calo bạn cần nạp trong 1 ngày, cùng với đó là [mainGroupsPercent]% lượng [nhóm] cần trong 1 ngày của bạn." (Nếu là nhóm Vitamin và khoáng chất thì không cần ghi % của nhóm này, chỉ ghi % calo).
2. VẾ 2: Đọc [diseaseImpact]:
   - Nếu có bệnh: "Tuy nhiên, do bạn bị bệnh [disease], 100g [Tên thực phẩm] đã chiếm [percentCeiling]% lượng [nutrient] bạn có thể nạp vào trong 1 ngày." Sau đó đưa ra nhận định uyển chuyển (nếu % thấp thì trấn an yên tâm sử dụng; nếu % cao thì khuyên cân nhắc/tiết chế).
   - Nếu [diseaseImpact] rỗng hoặc người dùng khỏe mạnh: Bỏ qua câu trên và khẳng định thực phẩm lành mạnh, an tâm dùng.
3. VẾ 3: Dựa vào khối lượng [holdingWeight_g] bạn đang có, hãy đưa ra một gợi ý sử dụng đơn giản, tự nhiên và hợp lý (ví dụ: lượng này đủ cho mấy bữa ăn, hoặc nên chia làm mấy bữa...).
4. VẾ 4: "Vì thực phẩm này đã cung cấp một phần [mainGroups], bạn nên dùng thêm [sử dụng CHÍNH XÁC các nguyên liệu và khối lượng đã được tính toán trong suggestedSupplements] để bổ sung thêm [missingGroups]... đảm bảo đủ dinh dưỡng và an toàn cho tình trạng sức khỏe của bạn." (Bắt buộc sử dụng đúng tên nguyên liệu và số lượng gram/quả đã được tính sẵn trong suggestedSupplements; tuyệt đối KHÔNG tự bịa số lượng khác và chỉ dùng nguyên liệu tươi sống thô, không gợi ý món đã nấu chín).
`.trim();

            const result = await model.generateContent(prompt);
            const text = result.response.text().trim();
            return { suggestion: text };
        } catch (error: any) {
            const errorMsg = error?.message || String(error);
            this.logger.error("Lỗi khi gọi Google Gemini API:", errorMsg);
            throw error;
        }
    }
}
