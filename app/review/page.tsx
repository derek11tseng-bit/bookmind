"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import ReactMarkdown from "react-markdown";

type Flashcard = {
  id: string;
  book_id: string;
  front: string;
  back: string;
  ease_factor: number;
  interval: number;
  repetitions: number;
  next_review: string;
  books?: { title: string };
};

type Book = {
  id: string;
  title: string;
};

export default function ReviewPage() {
  const router = useRouter();
  const [books, setBooks] = useState<Book[]>([]);
  const [cards, setCards] = useState<Flashcard[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [selectedBook, setSelectedBook] = useState<string | null>(null);
  const [completed, setCompleted] = useState(false);
  const [stats, setStats] = useState({ total: 0, reviewed: 0 });

  useEffect(() => {
    fetchBooks();
  }, []);

  useEffect(() => {
    fetchCards();
  }, [selectedBook]);

  async function fetchBooks() {
    const { data } = await supabase
      .from("books")
      .select("id, title")
      .order("created_at", { ascending: false });
    setBooks(data || []);
  }

  async function fetchCards() {
    setLoading(true);
    const url = selectedBook
      ? `/api/flashcard?bookId=${selectedBook}`
      : "/api/flashcard";
    const res = await fetch(url);
    const data = await res.json();
    const cardList = Array.isArray(data) ? data : [];
    setCards(cardList);
    setCurrentIndex(0);
    setFlipped(false);
    setCompleted(false);
    setStats({ total: cardList.length, reviewed: 0 });
    setLoading(false);
  }

  async function handleGenerate(bookId: string) {
    setGenerating(true);
    try {
      const res = await fetch("/api/flashcard", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      alert(`成功生成 ${data.count} 張卡片！`);
      setSelectedBook(bookId);
      fetchCards();
    } catch (err) {
      alert(err instanceof Error ? err.message : "生成失敗");
    } finally {
      setGenerating(false);
    }
  }

  async function handleReview(quality: number) {
    const card = cards[currentIndex];
    if (!card) return;

    await fetch("/api/flashcard", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: card.id, quality }),
    });

    const newReviewed = stats.reviewed + 1;
    setStats((prev) => ({ ...prev, reviewed: newReviewed }));

    if (currentIndex + 1 < cards.length) {
      setCurrentIndex((prev) => prev + 1);
      setFlipped(false);
    } else {
      setCompleted(true);
    }
  }

  const currentCard = cards[currentIndex];
  const progress = stats.total > 0 ? ((stats.reviewed / stats.total) * 100).toFixed(0) : 0;

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Noto+Serif+TC:wght@400;600&family=Noto+Sans+TC:wght@300;400&display=swap');
        .review-page { min-height: 100vh; background: #f8f4ef; font-family: 'Noto Sans TC', sans-serif; padding: 2rem; }
        .review-header { margin-bottom: 2rem; }
        .review-heading { font-family: 'Noto Serif TC', serif; font-size: 1.75rem; font-weight: 600; color: #2c2416; margin-bottom: 0.5rem; }
        .review-heading span { color: #8b7355; }
        .review-sub { font-size: 0.85rem; color: #a89070; }
        .book-selector { display: flex; gap: 0.5rem; flex-wrap: wrap; margin-bottom: 2rem; }
        .book-pill { padding: 0.45rem 1rem; border-radius: 9999px; font-size: 0.82rem; cursor: pointer; border: 1px solid #ddd3c4; background: #fff; color: #5a4a3a; transition: all 0.15s; font-family: 'Noto Sans TC', sans-serif; }
        .book-pill:hover { border-color: #8b7355; }
        .book-pill.active { background: #2c2416; color: #f5ede0; border-color: #2c2416; }
        .gen-btn { padding: 0.45rem 1rem; border-radius: 9999px; font-size: 0.82rem; cursor: pointer; border: 1px solid #8b7355; background: transparent; color: #8b7355; transition: all 0.15s; font-family: 'Noto Sans TC', sans-serif; }
        .gen-btn:hover:not(:disabled) { background: #8b7355; color: #f5ede0; }
        .gen-btn:disabled { opacity: 0.5; cursor: not-allowed; }
        .progress-bar { height: 6px; background: #e8ddd0; border-radius: 3px; margin-bottom: 2rem; overflow: hidden; }
        .progress-fill { height: 100%; background: #8b7355; border-radius: 3px; transition: width 0.3s; }
        .progress-text { font-size: 0.78rem; color: #a89070; margin-bottom: 0.5rem; text-align: right; }
        .card-container { perspective: 1000px; max-width: 600px; margin: 0 auto; }
        .card { position: relative; min-height: 300px; cursor: pointer; transform-style: preserve-3d; transition: transform 0.5s; }
        .card.flipped { transform: rotateY(180deg); }
        .card-face { position: absolute; width: 100%; min-height: 300px; backface-visibility: hidden; border-radius: 16px; padding: 2.5rem; display: flex; flex-direction: column; justify-content: center; }
        .card-front { background: #fff; border: 1px solid #e8ddd0; box-shadow: 0 4px 20px rgba(44,36,22,0.08); }
        .card-back { background: #2c2416; color: #f5ede0; transform: rotateY(180deg); }
        .card-label { font-size: 0.72rem; letter-spacing: 0.1em; color: #a89070; margin-bottom: 1rem; text-transform: uppercase; }
        .card-back .card-label { color: #c8b89a; }
        .card-text { font-size: 1.1rem; line-height: 1.8; text-align: center; }
        .card-front .card-text { color: #2c2416; font-family: 'Noto Serif TC', serif; }
        .card-back .card-text { color: #f5ede0; }
        .card-back .markdown-body { color: #f5ede0; line-height: 1.8; font-size: 0.95rem; }
        .card-back .markdown-body strong { color: #f5ede0; }
        .card-back .markdown-body code { background: rgba(255,255,255,0.15); color: #f5ede0; }
        .card-back .markdown-body h2, .card-back .markdown-body h3 { color: #f5ede0; font-family: 'Noto Serif TC', serif; }
        .card-back .markdown-body ul, .card-back .markdown-body ol { padding-left: 1.5rem; }
        .card-hint { font-size: 0.78rem; color: #c8b89a; text-align: center; margin-top: 1rem; }
        .card-book { font-size: 0.75rem; color: #a89070; text-align: center; margin-top: auto; padding-top: 1rem; }
        .card-back .card-book { color: #8b7355; }
        .review-btns { display: flex; gap: 0.75rem; justify-content: center; margin-top: 2rem; max-width: 600px; margin-left: auto; margin-right: auto; }
        .review-btn { flex: 1; padding: 0.85rem; border: none; border-radius: 12px; font-size: 0.9rem; cursor: pointer; font-family: 'Noto Sans TC', sans-serif; transition: all 0.2s; }
        .review-btn:hover { transform: translateY(-2px); }
        .btn-again { background: #e74c3c; color: #fff; }
        .btn-again:hover { background: #c0392b; }
        .btn-hard { background: #e67e22; color: #fff; }
        .btn-hard:hover { background: #d35400; }
        .btn-good { background: #27ae60; color: #fff; }
        .btn-good:hover { background: #219a52; }
        .btn-easy { background: #2980b9; color: #fff; }
        .btn-easy:hover { background: #2471a3; }
        .flip-hint { text-align: center; margin-top: 1.5rem; font-size: 0.82rem; color: #a89070; }
        .completed-screen { text-align: center; padding: 4rem 1rem; }
        .completed-icon { font-size: 4rem; margin-bottom: 1rem; }
        .completed-title { font-family: 'Noto Serif TC', serif; font-size: 1.5rem; color: #2c2416; margin-bottom: 0.5rem; }
        .completed-desc { font-size: 0.9rem; color: #a89070; margin-bottom: 2rem; }
        .completed-btn { padding: 0.65rem 1.5rem; background: #2c2416; color: #f5ede0; border: none; border-radius: 9999px; font-size: 0.85rem; cursor: pointer; font-family: 'Noto Sans TC', sans-serif; transition: background 0.2s; }
        .completed-btn:hover { background: #8b7355; }
        .empty-review { text-align: center; padding: 4rem 1rem; color: #a89070; }
        .empty-review h2 { font-family: 'Noto Serif TC', serif; color: #2c2416; font-size: 1.3rem; margin-bottom: 0.75rem; }
        .empty-review p { font-size: 0.9rem; margin-bottom: 0.3rem; }
      `}</style>

      <div className="review-page">
        <div className="review-header">
          <h1 className="review-heading">
            複習<span> Flashcard</span>
          </h1>
          <p className="review-sub">使用間隔重複法，有效記憶書中重點</p>
        </div>

        <div className="book-selector">
          <button
            className={`book-pill ${selectedBook === null ? "active" : ""}`}
            onClick={() => setSelectedBook(null)}
          >
            全部書籍
          </button>
          {books.map((book) => (
            <button
              key={book.id}
              className={`book-pill ${selectedBook === book.id ? "active" : ""}`}
              onClick={() => setSelectedBook(book.id)}
            >
              {book.title}
            </button>
          ))}
        </div>

        {selectedBook && (
          <div style={{ marginBottom: "1.5rem" }}>
            <button
              className="gen-btn"
              onClick={() => handleGenerate(selectedBook)}
              disabled={generating}
            >
              {generating ? "AI 生成中…" : "🤖 重新生成卡片"}
            </button>
          </div>
        )}

        {loading ? (
          <div style={{ textAlign: "center", padding: "3rem", color: "#a89070" }}>
            載入中…
          </div>
        ) : cards.length === 0 ? (
          <div className="empty-review">
            <h2>目前沒有需要複習的卡片</h2>
            <p>選擇一本書，點擊「重新生成卡片」讓 AI 製作 Flashcard</p>
            <p>或者所有卡片都已複習完畢，明天再來！</p>
          </div>
        ) : completed ? (
          <div className="completed-screen">
            <div className="completed-icon">🎉</div>
            <h2 className="completed-title">太棒了！</h2>
            <p className="completed-desc">
              你完成了 {stats.reviewed} 張卡片的複習
            </p>
            <button className="completed-btn" onClick={() => router.push("/")}>
              返回書庫
            </button>
          </div>
        ) : (
          <>
            <div className="progress-text">
              {stats.reviewed} / {stats.total} 張
            </div>
            <div className="progress-bar">
              <div className="progress-fill" style={{ width: `${progress}%` }} />
            </div>

            <div className="card-container">
              <div
                className={`card ${flipped ? "flipped" : ""}`}
                onClick={() => setFlipped(!flipped)}
              >
                <div className="card-face card-front">
                  <div className="card-label">Question</div>
                  <div className="card-text">{currentCard?.front}</div>
                  <div className="card-book">
                    {currentCard?.books?.title || ""}
                  </div>
                </div>
                <div className="card-face card-back">
                  <div className="card-label">Answer</div>
                  <div className="card-text">
                    <div className="markdown-body">
                      <ReactMarkdown>{currentCard?.back || ""}</ReactMarkdown>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {!flipped ? (
              <div className="flip-hint">點擊卡片查看答案</div>
            ) : (
              <div className="review-btns">
                <button className="review-btn btn-again" onClick={() => handleReview(1)}>
                  不熟
                </button>
                <button className="review-btn btn-hard" onClick={() => handleReview(3)}>
                  普通
                </button>
                <button className="review-btn btn-good" onClick={() => handleReview(4)}>
                  熟練
                </button>
                <button className="review-btn btn-easy" onClick={() => handleReview(5)}>
                  完美
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}
