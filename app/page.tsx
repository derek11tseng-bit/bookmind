"use client";
import { supabase } from "@/lib/supabase";
import { useEffect, useState } from "react";
import Link from "next/link";

interface Book {
  id: string;
  title: string;
  author?: string;
  created_at: string;
  full_summary?: string;
  file_url?: string;
  cover_color?: string;
}

const MOCK_BOOKS: Book[] = [];

const SPINE_COLORS = [
  "#c8b89a",
  "#8fada7",
  "#b5987a",
  "#9ab5ad",
  "#c4a882",
  "#7a9e97",
  "#d4b896",
  "#6b9992",
  "#bfa882",
  "#8aaba4",
];

function getSpineColor(id: string): string {
  const index = id.charCodeAt(0) % SPINE_COLORS.length;
  return SPINE_COLORS[index];
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString("zh-TW", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function BookCard({ book }: { book: Book }) {
  const spineColor = book.cover_color || getSpineColor(book.id);
  return (
    <Link href={`/book/${book.id}`} className="book-card group">
      <div className="book-spine" style={{ background: spineColor }} />
      <div className="book-cover" style={{ borderLeftColor: spineColor }}>
        <div className="book-cover-inner">
          <div className="book-title-area">
            <p className="book-label">BOOK</p>
            <h3 className="book-title">{book.title}</h3>
            {book.author && <p className="book-author">{book.author}</p>}
          </div>
          {book.full_summary && (
            <p className="book-summary">{book.full_summary.slice(0, 80)}…</p>
          )}
          <div className="book-meta">
            <span className="book-date">📅 {formatDate(book.created_at)}</span>
            <span className="book-read-link">閱讀 →</span>
          </div>
        </div>
      </div>
    </Link>
  );
}

function EmptyState() {
  return (
    <div className="empty-state">
      <div className="empty-shelf">
        <div className="shelf-books">
          {[...Array(5)].map((_, i) => (
            <div
              key={i}
              className="shelf-book-dummy"
              style={{
                height: `${80 + i * 12}px`,
                background: SPINE_COLORS[i],
                opacity: 0.35 + i * 0.08,
              }}
            />
          ))}
        </div>
        <div className="shelf-plank" />
      </div>
      <h2 className="empty-title">你的書庫還是空的</h2>
      <p className="empty-desc">
        上傳第一本 PDF，讓 AI 幫你摘要、問答、整理筆記
      </p>
      <Link href="/upload" className="cta-button">
        <span className="cta-icon">＋</span>上傳第一本書
      </Link>
    </div>
  );
}

export default function HomePage() {
  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    async function fetchBooks() {
      const { data, error } = await supabase
        .from("books")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) console.error("Supabase error:", JSON.stringify(error));
      setBooks(data || []);
      setLoading(false);
    }
    fetchBooks();
  }, []);

  const filteredBooks = books.filter(
    (b) =>
      b.title.toLowerCase().includes(search.toLowerCase()) ||
      (b.author && b.author.toLowerCase().includes(search.toLowerCase())),
  );

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Noto+Serif+TC:wght@400;600&family=Noto+Sans+TC:wght@300;400&display=swap');
        .home-page { min-height: 100vh; padding: 2.5rem 2rem 4rem; font-family: 'Noto Sans TC', sans-serif; background: #f8f4ef; }
        .page-header { display: flex; align-items: flex-end; justify-content: space-between; margin-bottom: 2rem; gap: 1rem; flex-wrap: wrap; }
        .page-heading { font-family: 'Noto Serif TC', serif; font-size: 1.75rem; font-weight: 600; color: #2c2416; letter-spacing: 0.02em; }
        .page-heading span { color: #8b7355; }
        .book-count { font-size: 0.8rem; color: #a89070; margin-top: 0.2rem; }
        .header-actions { display: flex; align-items: center; gap: 0.75rem; }
        .search-box { position: relative; }
        .search-input { padding: 0.5rem 1rem 0.5rem 2.4rem; border: 1.5px solid #ddd3c4; border-radius: 9999px; font-size: 0.85rem; background: #fff; color: #2c2416; font-family: 'Noto Sans TC', sans-serif; outline: none; transition: border-color 0.2s; width: 200px; }
        .search-input:focus { border-color: #8b7355; }
        .search-icon { position: absolute; left: 0.8rem; top: 50%; transform: translateY(-50%); color: #a89070; font-size: 0.9rem; }
        .upload-btn { display: inline-flex; align-items: center; gap: 0.4rem; padding: 0.5rem 1.2rem; background: #2c2416; color: #f5ede0; border-radius: 9999px; font-size: 0.85rem; font-family: 'Noto Sans TC', sans-serif; text-decoration: none; transition: background 0.2s, transform 0.15s; }
        .upload-btn:hover { background: #8b7355; transform: translateY(-1px); }
        .book-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 1.5rem; }
        .book-card { display: flex; border-radius: 4px 12px 12px 4px; overflow: hidden; background: #fff; box-shadow: 2px 4px 16px rgba(44,36,22,0.08); text-decoration: none; transition: transform 0.2s, box-shadow 0.2s; cursor: pointer; }
        .book-card:hover { transform: translateY(-4px) rotate(-0.5deg); box-shadow: 4px 12px 28px rgba(44,36,22,0.14); }
        .book-spine { width: 14px; flex-shrink: 0; opacity: 0.85; }
        .book-cover { flex: 1; border-left: 1px solid rgba(0,0,0,0.06); padding: 1.25rem 1.2rem 1rem; display: flex; flex-direction: column; }
        .book-cover-inner { display: flex; flex-direction: column; height: 100%; gap: 0.5rem; }
        .book-title-area { flex: 1; }
        .book-label { font-size: 0.6rem; letter-spacing: 0.15em; color: #a89070; margin-bottom: 0.3rem; }
        .book-title { font-family: 'Noto Serif TC', serif; font-size: 1.05rem; font-weight: 600; color: #2c2416; line-height: 1.4; margin-bottom: 0.25rem; }
        .book-author { font-size: 0.78rem; color: #8b7355; }
        .book-summary { font-size: 0.75rem; color: #7a6a58; line-height: 1.55; border-top: 1px dashed #e8ddd0; padding-top: 0.5rem; }
        .book-meta { display: flex; align-items: center; justify-content: space-between; font-size: 0.72rem; color: #a89070; border-top: 1px solid #f0e8dc; padding-top: 0.5rem; margin-top: auto; }
        .book-read-link { color: #8b7355; font-weight: 500; transition: color 0.15s; }
        .book-card:hover .book-read-link { color: #2c2416; }
        .empty-state { display: flex; flex-direction: column; align-items: center; padding: 4rem 1rem; text-align: center; }
        .shelf-books { display: flex; align-items: flex-end; gap: 6px; justify-content: center; }
        .shelf-book-dummy { width: 22px; border-radius: 2px 4px 0 0; }
        .shelf-plank { height: 8px; background: linear-gradient(to bottom, #c8a87a, #b5936a); border-radius: 3px; box-shadow: 0 3px 8px rgba(44,36,22,0.15); }
        .empty-title { font-family: 'Noto Serif TC', serif; font-size: 1.4rem; color: #2c2416; margin: 1.5rem 0 0.6rem; }
        .empty-desc { font-size: 0.9rem; color: #8b7355; margin-bottom: 2rem; max-width: 320px; line-height: 1.7; }
        .cta-button { display: inline-flex; align-items: center; gap: 0.5rem; padding: 0.75rem 2rem; background: #2c2416; color: #f5ede0; border-radius: 9999px; font-size: 0.9rem; font-family: 'Noto Sans TC', sans-serif; text-decoration: none; transition: background 0.2s, transform 0.15s; box-shadow: 0 4px 14px rgba(44,36,22,0.2); }
        .cta-button:hover { background: #8b7355; transform: translateY(-2px); }
        .loading-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 1.5rem; }
        .skeleton-card { height: 150px; border-radius: 4px 12px 12px 4px; background: linear-gradient(90deg, #ede8e0 25%, #e4ddd3 50%, #ede8e0 75%); background-size: 200% 100%; animation: shimmer 1.4s infinite; }
        @keyframes shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }
        .no-results { text-align: center; padding: 3rem; color: #a89070; font-size: 0.9rem; }
      `}</style>
      <div className="home-page">
        <div className="page-header">
          <div>
            <h1 className="page-heading">
              我的<span>書庫</span>
            </h1>
            {!loading && books.length > 0 && (
              <p className="book-count">共 {books.length} 本書</p>
            )}
          </div>
          <div className="header-actions">
            {books.length > 0 && (
              <div className="search-box">
                <span className="search-icon">🔍</span>
                <input
                  className="search-input"
                  placeholder="搜尋書名、作者…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            )}
            <Link href="/upload" className="upload-btn">
              <span>＋</span>上傳書籍
            </Link>
          </div>
        </div>
        {loading ? (
          <div className="loading-grid">
            {[...Array(4)].map((_, i) => (
              <div
                key={i}
                className="skeleton-card"
                style={{ animationDelay: `${i * 0.1}s` }}
              />
            ))}
          </div>
        ) : books.length === 0 ? (
          <EmptyState />
        ) : filteredBooks.length === 0 ? (
          <div className="no-results">
            <p>沒有符合「{search}」的書籍</p>
          </div>
        ) : (
          <div className="book-grid">
            {filteredBooks.map((book) => (
              <BookCard key={book.id} book={book} />
            ))}
          </div>
        )}
      </div>
    </>
  );
}
