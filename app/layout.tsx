import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Chấm bài AI — Học Văn Cùng Ai",
  description: "Nộp bài văn, nhận điểm và nhận xét tự động",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body>{children}</body>
    </html>
  );
}
