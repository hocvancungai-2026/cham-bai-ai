import { NextRequest, NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";

const DB_PATH = path.join(process.cwd(), "data", "de-bai.json");

async function docDB() {
  try {
    await fs.mkdir(path.dirname(DB_PATH), { recursive: true });
    const raw = await fs.readFile(DB_PATH, "utf-8");
    return JSON.parse(raw);
  } catch {
    return { deBai: [], baiNop: [] };
  }
}

async function luuDB(data: object) {
  await fs.mkdir(path.dirname(DB_PATH), { recursive: true });
  await fs.writeFile(DB_PATH, JSON.stringify(data, null, 2), "utf-8");
}

// GET — lấy danh sách đề
export async function GET() {
  const db = await docDB();
  return NextResponse.json(db);
}

// POST — thêm đề mới hoặc lưu bài nộp
export async function POST(req: NextRequest) {
  const body = await req.json();
  const db = await docDB();

  if (body.action === "them-de") {
    const de = {
      id: "DE" + Date.now(),
      ...body.de,
      taoLuc: new Date().toLocaleString("vi-VN"),
    };
    db.deBai.unshift(de);
    await luuDB(db);
    return NextResponse.json({ ok: true, de });
  }

  if (body.action === "xoa-de") {
    db.deBai = db.deBai.filter((d: { id: string }) => d.id !== body.id);
    await luuDB(db);
    return NextResponse.json({ ok: true });
  }

  if (body.action === "luu-bai") {
    const bai = {
      id: Date.now(),
      ...body.bai,
      thoiGian: new Date().toLocaleString("vi-VN"),
    };
    db.baiNop.unshift(bai);
    await luuDB(db);
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ ok: false }, { status: 400 });
}
