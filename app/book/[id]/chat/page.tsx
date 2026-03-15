"use client";

import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import ReactMarkdown from "react-markdown";

type Message = {
  role: "user" | "assistant";
  content: string;
};

export default function ChatPage() {
  const { id } = useParams();
  const router = useRouter();
  const [bookTitle, setBookTitle] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    async function fetchBook() {
      const { data } = await supabase
        .from("books")
        .select("title")
        .eq("id", id)
        .single();
      if (data) setBookTitle(data.title);
      setPageLoading(false);
    }
    fetchBook();
  }, [id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function handleSend() {
    const trimmed = input.trim();
    if (!trimmed || loading) return;

    const userMsg: Message = { role: "user", content: trimmed };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    // 加入空的 assistant 訊息用於串流
    setMessages((prev) => [...prev, { role: "assistant", content: "" }]);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookId: id,
          message: trimmed,
          history: messages,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "對話失敗");
      }

      const reader = res.body?.getReader();
      const decoder = new TextDecoder();

      if (!reader) throw new Error("無法讀取串流");

      let buffer = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          const data = line.slice(6);
          if (data === "[DONE]") break;

          try {
            const parsed = JSON.parse(data);
            if (parsed.text) {
              setMessages((prev) => {
                const updated = [...prev];
                const last = updated[updated.length - 1];
                if (last.role === "assistant") {
                  last.content += parsed.text;
                }
                return updated;
              });
            }
            if (parsed.error) {
              throw new Error(parsed.error);
            }
          } catch {}
        }
      }
    } catch (err) {
      setMessages((prev) => {
        const updated = [...prev];
        const last = updated[updated.length - 1];
        if (last.role === "assistant" && !last.content) {
          last.content = `❌ ${err instanceof Error ? err.message : "對話失敗，請重試"}`;
        }
        return updated;
      });
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  async function saveAsNote(content: string) {
    try {
      await fetch("/api/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookId: id,
          content,
          source: "ai_chat",
          tags: ["AI 對話"],
        }),
      });
      alert("已儲存至筆記！");
    } catch {
      alert("儲存失敗");
    }
  }

  if (pageLoading) return <div className="loading-screen">載入中…</div>;

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Noto+Serif+TC:wght@400;600&family=Noto+Sans+TC:wght@300;400&display=swap');
        .loading-screen { min-height: 100vh; display: flex; align-items: center; justify-content: center; font-family: 'Noto Sans TC', sans-serif; color: #a89070; background: #f8f4ef; }
        .chat-page { display: flex; flex-direction: column; height: 100vh; background: #f8f4ef; font-family: 'Noto Sans TC', sans-serif; }
        .chat-header { background: #2c2416; color: #f5ede0; padding: 1.25rem 2rem; flex-shrink: 0; }
        .chat-back { background: none; border: none; color: #c8b89a; cursor: pointer; font-size: 0.85rem; margin-bottom: 0.5rem; padding: 0; display: flex; align-items: center; gap: 0.4rem; transition: color 0.2s; font-family: 'Noto Sans TC', sans-serif; }
        .chat-back:hover { color: #f5ede0; }
        .chat-title { font-family: 'Noto Serif TC', serif; font-size: 1.25rem; font-weight: 600; display: flex; align-items: center; gap: 0.5rem; }
        .chat-messages { flex: 1; overflow-y: auto; padding: 1.5rem 2rem; display: flex; flex-direction: column; gap: 1rem; }
        .msg { max-width: 80%; padding: 1rem 1.25rem; border-radius: 12px; line-height: 1.7; font-size: 0.92rem; }
        .msg-user { align-self: flex-end; background: #2c2416; color: #f5ede0; border-bottom-right-radius: 4px; }
        .msg-assistant { align-self: flex-start; background: #fff; color: #3a2e22; border: 1px solid #e8ddd0; border-bottom-left-radius: 4px; }
        .msg-assistant .markdown-body { color: #3a2e22; line-height: 1.8; }
        .msg-assistant .markdown-body h1, .msg-assistant .markdown-body h2, .msg-assistant .markdown-body h3 { font-family: 'Noto Serif TC', serif; color: #2c2416; margin-top: 1rem; }
        .msg-assistant .markdown-body h2 { font-size: 1.05rem; }
        .msg-assistant .markdown-body h3 { font-size: 0.95rem; }
        .msg-assistant .markdown-body ul, .msg-assistant .markdown-body ol { padding-left: 1.5rem; }
        .msg-assistant .markdown-body li { margin-bottom: 0.3rem; }
        .msg-assistant .markdown-body strong { color: #2c2416; }
        .msg-assistant .markdown-body code { background: #f0ebe4; padding: 0.1rem 0.35rem; border-radius: 4px; font-size: 0.85rem; }
        .msg-assistant .markdown-body pre { background: #f5f0ea; padding: 1rem; border-radius: 8px; overflow-x: auto; }
        .msg-actions { display: flex; gap: 0.5rem; margin-top: 0.5rem; }
        .msg-action-btn { background: none; border: none; color: #a89070; cursor: pointer; font-size: 0.75rem; padding: 0.2rem 0.4rem; transition: color 0.15s; font-family: 'Noto Sans TC', sans-serif; }
        .msg-action-btn:hover { color: #8b7355; }
        .welcome-msg { text-align: center; color: #a89070; padding: 3rem 1rem; }
        .welcome-msg h2 { font-family: 'Noto Serif TC', serif; color: #2c2416; font-size: 1.2rem; margin-bottom: 0.75rem; }
        .welcome-msg p { font-size: 0.9rem; margin-bottom: 0.4rem; }
        .suggestions { display: flex; flex-wrap: wrap; gap: 0.5rem; justify-content: center; margin-top: 1.5rem; }
        .suggestion-btn { padding: 0.5rem 1rem; background: #fff; border: 1px solid #e8ddd0; border-radius: 9999px; font-size: 0.8rem; color: #5a4a3a; cursor: pointer; transition: all 0.15s; font-family: 'Noto Sans TC', sans-serif; }
        .suggestion-btn:hover { background: #2c2416; color: #f5ede0; border-color: #2c2416; }
        .chat-input-area { padding: 1rem 2rem 1.5rem; background: #fff; border-top: 1px solid #e8ddd0; flex-shrink: 0; }
        .input-wrapper { display: flex; gap: 0.75rem; align-items: flex-end; }
        .chat-textarea { flex: 1; padding: 0.75rem 1rem; border: 1.5px solid #ddd3c4; border-radius: 12px; font-size: 0.9rem; font-family: 'Noto Sans TC', sans-serif; resize: none; outline: none; transition: border-color 0.2s; min-height: 44px; max-height: 120px; line-height: 1.5; color: #2c2416; background: #fdf8f3; }
        .chat-textarea:focus { border-color: #8b7355; }
        .send-btn { padding: 0.7rem 1.5rem; background: #2c2416; color: #f5ede0; border: none; border-radius: 12px; font-size: 0.9rem; cursor: pointer; font-family: 'Noto Sans TC', sans-serif; transition: all 0.2s; flex-shrink: 0; }
        .send-btn:hover:not(:disabled) { background: #8b7355; }
        .send-btn:disabled { opacity: 0.5; cursor: not-allowed; }
        .typing-indicator { display: flex; gap: 4px; padding: 0.5rem 0; }
        .typing-dot { width: 6px; height: 6px; background: #a89070; border-radius: 50%; animation: bounce 1.4s infinite ease-in-out; }
        .typing-dot:nth-child(2) { animation-delay: 0.2s; }
        .typing-dot:nth-child(3) { animation-delay: 0.4s; }
        @keyframes bounce { 0%, 80%, 100% { transform: translateY(0); } 40% { transform: translateY(-6px); } }
      `}</style>

      <div className="chat-page">
        <div className="chat-header">
          <button className="chat-back" onClick={() => router.push(`/book/${id}`)}>
            ← 返回書籍
          </button>
          <div className="chat-title">
            💬 AI 對話 — {bookTitle}
          </div>
        </div>

        <div className="chat-messages">
          {messages.length === 0 && (
            <div className="welcome-msg">
              <h2>開始與 AI 對話</h2>
              <p>針對《{bookTitle}》提出任何問題</p>
              <p>AI 會根據書中內容回答你</p>
              <div className="suggestions">
                <button
                  className="suggestion-btn"
                  onClick={() => setInput("這本書的核心主旨是什麼？")}
                >
                  核心主旨是什麼？
                </button>
                <button
                  className="suggestion-btn"
                  onClick={() => setInput("請解釋書中最重要的三個概念")}
                >
                  最重要的三個概念
                </button>
                <button
                  className="suggestion-btn"
                  onClick={() => setInput("這本書的各章節之間有什麼邏輯關聯？")}
                >
                  章節邏輯關聯
                </button>
              </div>
            </div>
          )}

          {messages.map((msg, i) => (
            <div key={i}>
              <div className={`msg ${msg.role === "user" ? "msg-user" : "msg-assistant"}`}>
                {msg.role === "assistant" ? (
                  <>
                    {msg.content ? (
                      <div className="markdown-body">
                        <ReactMarkdown>{msg.content}</ReactMarkdown>
                      </div>
                    ) : (
                      <div className="typing-indicator">
                        <div className="typing-dot" />
                        <div className="typing-dot" />
                        <div className="typing-dot" />
                      </div>
                    )}
                  </>
                ) : (
                  msg.content
                )}
              </div>
              {msg.role === "assistant" && msg.content && (
                <div className="msg-actions">
                  <button
                    className="msg-action-btn"
                    onClick={() => saveAsNote(msg.content)}
                  >
                    📝 存為筆記
                  </button>
                  <button
                    className="msg-action-btn"
                    onClick={() => navigator.clipboard.writeText(msg.content)}
                  >
                    📋 複製
                  </button>
                </div>
              )}
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>

        <div className="chat-input-area">
          <div className="input-wrapper">
            <textarea
              ref={inputRef}
              className="chat-textarea"
              placeholder="輸入你的問題…"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              rows={1}
              disabled={loading}
            />
            <button
              className="send-btn"
              onClick={handleSend}
              disabled={!input.trim() || loading}
            >
              {loading ? "思考中…" : "發送"}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
