import Anthropic from "@anthropic-ai/sdk";
import { NextRequest, NextResponse } from "next/server";

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { baiLam, hinhThuc, de, barem, loaiBai, diemMax } = body;

    // Tạo system prompt chấm bài nghiêm ngặt
    const systemPrompt = `Bạn là giáo viên Ngữ văn THPT Việt Nam chuyên nghiệp, chấm bài theo chương trình 2018.
Nhiệm vụ của bạn:
1. Nếu nhận được ảnh bài viết tay: nhận diện chính xác chữ viết tay tiếng Việt, sau đó chấm điểm.
2. Nếu nhận được văn bản: chấm điểm trực tiếp.
Chấm theo đúng đề bài và barem được cung cấp.
Luôn trả về JSON hợp lệ, không thêm bất kỳ text nào ngoài JSON.`;

    // Tạo prompt chấm bài
    const prompt = `ĐỀ BÀI: ${de}

BAREM CHẤM ĐIỂM:
${barem}

THANG ĐIỂM: ${diemMax} điểm
LOẠI BÀI: ${loaiBai}

${hinhThuc === "text" ? `BÀI LÀM (văn bản):\n"""\n${baiLam}\n"""` : "BÀI LÀM: [Xem trong ảnh đính kèm]"}

Hãy chấm bài và trả về JSON theo đúng định dạng sau:
{
  "diem": <số thực, tối đa ${diemMax}>,
  "van_ban_nhan_dien": "<nếu là ảnh: văn bản nhận diện từ ảnh; nếu là text: để trống>",
  "uu_diem": "<2-3 câu nêu ưu điểm nổi bật>",
  "han_che": "<2-3 câu nêu hạn chế cần khắc phục>",
  "goi_y_sua": "<1-2 câu văn/đoạn văn mẫu gợi ý cách viết tốt hơn>",
  "nhan_xet_chung": "<3-4 câu nhận xét tổng thể, có lời động viên>",
  "chi_tiet_tieu_chi": "<chấm chi tiết theo từng mục trong barem>"
}`;

    // Gọi API — xử lý cả text lẫn ảnh
    let messageContent: Anthropic.MessageParam["content"];

    if (hinhThuc === "image" && baiLam) {
      // baiLam là base64 string: "data:image/jpeg;base64,..."
      const matches = baiLam.match(/^data:([^;]+);base64,(.+)$/);
      if (!matches) throw new Error("Định dạng ảnh không hợp lệ");
      const mediaType = matches[1] as "image/jpeg" | "image/png" | "image/webp";
      const base64Data = matches[2];

      messageContent = [
        {
          type: "image",
          source: { type: "base64", media_type: mediaType, data: base64Data },
        },
        { type: "text", text: prompt },
      ];
    } else {
      messageContent = prompt;
    }

    const response = await client.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 1500,
      system: systemPrompt,
      messages: [{ role: "user", content: messageContent }],
    });

    const text = response.content
      .map((c) => (c.type === "text" ? c.text : ""))
      .join("")
      .replace(/```json|```/g, "")
      .trim();

    const ketQua = JSON.parse(text);
    return NextResponse.json({ ok: true, ketQua });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ ok: false, error: String(err) }, { status: 500 });
  }
}
