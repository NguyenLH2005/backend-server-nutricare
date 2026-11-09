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

QUY TẮC QUAN TRỌNG VỀ KHỐI LƯỢNG:
- Luôn sử dụng khối lượng khẩu phần ăn thực tế [actualWeight_g hoặc holdingWeight_g]g mà người dùng đã chọn. TUYỆT ĐỐI KHÔNG đề cập hay sử dụng con số 100g.
- Các chỉ số % (caloriesPercent, mainGroupsPercent, diseaseImpact) trong dữ liệu đã được tính toán chính xác theo đúng khối lượng thực tế này.

HÃY VIẾT MỘT ĐOẠN TƯ VẤN NGẮN GỌN (3-4 CÂU TIẾNG VIỆT, LIỀN MẠCH, TỰ NHIÊN) TUÂN THỦ CẤU TRÚC SAU:

1. VẾ 1: "[Tên thực phẩm] là thực phẩm cung cấp chủ yếu [mainGroups]. Khẩu phần [actualWeight_g hoặc holdingWeight_g]g [Tên thực phẩm] chiếm [caloriesPercent]% lượng calo bạn cần nạp trong 1 ngày, cùng với đó là [mainGroupsPercent]% lượng [nhóm] cần trong 1 ngày của bạn." (Nếu là nhóm Vitamin và khoáng chất thì không cần ghi % của nhóm này, chỉ ghi % calo).
2. VẾ 2: Đọc [diseaseImpact]:
   - Nếu có bệnh: "Tuy nhiên, do bạn bị bệnh [disease], khẩu phần này đã chiếm [percentCeiling]% lượng [nutrient] bạn có thể nạp vào trong 1 ngày." Sau đó đưa ra nhận định uyển chuyển (nếu % thấp thì trấn an yên tâm sử dụng; nếu % cao thì khuyên cân nhắc/tiết chế).
   - Nếu [diseaseImpact] rỗng hoặc người dùng khỏe mạnh: Bỏ qua câu trên và khẳng định thực phẩm lành mạnh, an tâm dùng.
3. VẾ 3: Dựa vào khối lượng khẩu phần thực tế [actualWeight_g hoặc holdingWeight_g]g bạn đang chọn ăn, hãy đưa ra một gợi ý sử dụng đơn giản, tự nhiên và hợp lý (ví dụ: lượng này vừa vặn cho 1 bữa ăn, hoặc nên chia làm mấy bữa...).
4. VẾ 4: "Vì thực phẩm này đã cung cấp một phần [mainGroups], bạn nên dùng thêm [gợi ý các thực phẩm phù hợp trong suggestedSupplements] để bổ sung thêm [missingGroups]... đảm bảo đủ dinh dưỡng và an toàn cho tình trạng sức khỏe của bạn." (Chỉ nêu tên thực phẩm/nguyên liệu tươi sống thô, TUYỆT ĐỐI KHÔNG tự bịa hoặc đưa số lượng gram/quả riêng cho từng thực phẩm bổ sung, và không gợi ý món đã nấu chín).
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
