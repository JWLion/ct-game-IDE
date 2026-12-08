import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "DECO · 게임 만들기 연구소",
  description: "생각을 카드로, 카드를 게임으로. 관찰하고 고치며 자라는 컴퓨팅 사고.",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <body className="antialiased">{children}</body>
    </html>
  );
}
