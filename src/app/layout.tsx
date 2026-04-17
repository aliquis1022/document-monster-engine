import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Document Monster Engine",
  description: "条文構造を持つドキュメントを可視化するローカルファーストWebツール",
};

interface RootLayoutProps {
  children: React.ReactNode;
}

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html lang="ja">
      <body className="bg-gray-950 text-gray-100 min-h-screen">
        {children}
      </body>
    </html>
  );
}
