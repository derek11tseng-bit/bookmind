import type { Metadata } from "next";
import "./globals.css";
import Link from "next/link";
import { FiBook, FiUpload, FiRefreshCw } from "react-icons/fi";

// 網頁的標題與描述（顯示在瀏覽器分頁上）
export const metadata: Metadata = {
  title: "BookMind",
  description: "AI 教科書筆記整理工具",
};

// 這是整個 App 的最外層容器
// 所有頁面都會被包在這個 layout 裡面
// children 就是各頁面的內容（page.tsx）
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-TW">
      <body className="flex h-screen bg-gray-50 text-gray-900">
        {/* ===== 左側側邊欄 ===== */}
        <aside className="w-64 bg-white border-r border-gray-200 flex flex-col">
          {/* Logo 區域 */}
          <div className="p-6 border-b border-gray-200">
            <h1 className="text-xl font-bold text-blue-600">📚 BookMind</h1>
            <p className="text-sm text-gray-500 mt-1">AI 讀書筆記助手</p>
          </div>

          {/* 導覽連結 */}
          <nav className="flex-1 p-4 space-y-2">
            <Link
              href="/"
              className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-blue-50 text-gray-700 hover:text-blue-600 transition-colors"
            >
              <FiBook className="text-lg" />
              我的書庫
            </Link>

            <Link
              href="/upload"
              className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-blue-50 text-gray-700 hover:text-blue-600 transition-colors"
            >
              <FiUpload className="text-lg" />
              上傳 PDF
            </Link>

            <Link
              href="/review"
              className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-blue-50 text-gray-700 hover:text-blue-600 transition-colors"
            >
              <FiRefreshCw className="text-lg" />
              複習 Flashcard
            </Link>
          </nav>

          {/* 底部資訊 */}
          <div className="p-4 border-t border-gray-200 text-xs text-gray-400">
            BookMind v0.1 — 個人使用
          </div>
        </aside>

        {/* ===== 右側主要內容區 ===== */}
        <main className="flex-1 overflow-auto p-8">{children}</main>
      </body>
    </html>
  );
}
