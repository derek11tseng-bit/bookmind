"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import ReactMarkdown from "react-markdown";

type Note = {
  id: string;
  content: string;
  source: string;
  tags: string[];
  created_at: string;
  updated_at: string;
};

export default function NotesPage() {
  const { id } = useParams();
  const router = useRouter();
  const [bookTitle, setBookTitle] = useState("");
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState("");
  const [newContent, setNewContent] = useState("");
  const [newTagInput, setNewTagInput] = useState("");
  const [filterTag, setFilterTag] = useState<string | null>(null);
  const [showEditor, setShowEditor] = useState(false);

  useEffect(() => {
    fetchBook();
    fetchNotes();
  }, [id]);

  async function fetchBook() {
    const { data } = await supabase
      .from("books")
      .select("title")
      .eq("id", id)
      .single();
    if (data) setBookTitle(data.title);
  }

  async function fetchNotes() {
    setLoading(true);
    const res = await fetch(`/api/notes?bookId=${id}`);
    const data = await res.json();
    setNotes(Array.isArray(data) ? data : []);
    setLoading(false);
  }

  async function handleCreate() {
    if (!newContent.trim()) return;
    const tags = newTagInput
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    await fetch("/api/notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        bookId: id,
        content: newContent,
        source: "manual",
        tags,
      }),
    });

    setNewContent("");
    setNewTagInput("");
    setShowEditor(false);
    fetchNotes();
  }

  async function handleUpdate(noteId: string) {
    await fetch("/api/notes", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: noteId, content: editContent }),
    });
    setEditingId(null);
    fetchNotes();
  }

  async function handleDelete(noteId: string) {
    if (!confirm("確定要刪除這則筆記嗎？")) return;
    await fetch(`/api/notes?id=${noteId}`, { method: "DELETE" });
    fetchNotes();
  }

  async function handleAddTag(noteId: string, tag: string) {
    const note = notes.find((n) => n.id === noteId);
    if (!note || note.tags.includes(tag)) return;

    await fetch("/api/notes", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: noteId, tags: [...note.tags, tag] }),
    });
    fetchNotes();
  }

  async function handleRemoveTag(noteId: string, tag: string) {
    const note = notes.find((n) => n.id === noteId);
    if (!note) return;

    await fetch("/api/notes", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: noteId,
        tags: note.tags.filter((t) => t !== tag),
      }),
    });
    fetchNotes();
  }

  // 收集所有 tags
  const allTags = [...new Set(notes.flatMap((n) => n.tags))].sort();

  const filteredNotes = filterTag
    ? notes.filter((n) => n.tags.includes(filterTag))
    : notes;

  function formatDate(dateStr: string) {
    return new Date(dateStr).toLocaleDateString("zh-TW", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  if (loading) return <div className="loading-screen">載入中…</div>;

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Noto+Serif+TC:wght@400;600&family=Noto+Sans+TC:wght@300;400&display=swap');
        .loading-screen { min-height: 100vh; display: flex; align-items: center; justify-content: center; font-family: 'Noto Sans TC', sans-serif; color: #a89070; background: #f8f4ef; }
        .notes-page { min-height: 100vh; background: #f8f4ef; font-family: 'Noto Sans TC', sans-serif; }
        .notes-header { background: #2c2416; color: #f5ede0; padding: 1.25rem 2rem; }
        .notes-back { background: none; border: none; color: #c8b89a; cursor: pointer; font-size: 0.85rem; margin-bottom: 0.5rem; padding: 0; display: flex; align-items: center; gap: 0.4rem; transition: color 0.2s; font-family: 'Noto Sans TC', sans-serif; }
        .notes-back:hover { color: #f5ede0; }
        .notes-title { font-family: 'Noto Serif TC', serif; font-size: 1.25rem; font-weight: 600; }
        .notes-toolbar { padding: 1.25rem 2rem; display: flex; align-items: center; justify-content: space-between; gap: 1rem; flex-wrap: wrap; }
        .tag-filters { display: flex; gap: 0.4rem; flex-wrap: wrap; align-items: center; }
        .tag-filter { padding: 0.35rem 0.8rem; border-radius: 9999px; font-size: 0.78rem; cursor: pointer; border: 1px solid #ddd3c4; background: #fff; color: #5a4a3a; transition: all 0.15s; font-family: 'Noto Sans TC', sans-serif; }
        .tag-filter:hover { border-color: #8b7355; }
        .tag-filter.active { background: #2c2416; color: #f5ede0; border-color: #2c2416; }
        .add-note-btn { padding: 0.5rem 1.25rem; background: #2c2416; color: #f5ede0; border: none; border-radius: 9999px; font-size: 0.85rem; cursor: pointer; font-family: 'Noto Sans TC', sans-serif; transition: all 0.2s; }
        .add-note-btn:hover { background: #8b7355; }
        .notes-content { padding: 0 2rem 2rem; }
        .note-editor { background: #fff; border: 1px solid #e8ddd0; border-radius: 12px; padding: 1.5rem; margin-bottom: 1.5rem; }
        .note-textarea { width: 100%; min-height: 150px; padding: 0.75rem 1rem; border: 1.5px solid #ddd3c4; border-radius: 8px; font-size: 0.9rem; font-family: 'Noto Sans TC', sans-serif; resize: vertical; outline: none; transition: border-color 0.2s; color: #2c2416; background: #fdf8f3; line-height: 1.7; }
        .note-textarea:focus { border-color: #8b7355; }
        .editor-footer { display: flex; align-items: center; gap: 0.75rem; margin-top: 0.75rem; flex-wrap: wrap; }
        .tag-input { padding: 0.4rem 0.75rem; border: 1px solid #ddd3c4; border-radius: 8px; font-size: 0.8rem; font-family: 'Noto Sans TC', sans-serif; outline: none; color: #2c2416; flex: 1; min-width: 150px; }
        .tag-input:focus { border-color: #8b7355; }
        .editor-actions { display: flex; gap: 0.5rem; margin-left: auto; }
        .save-btn { padding: 0.45rem 1.25rem; background: #2c2416; color: #f5ede0; border: none; border-radius: 8px; font-size: 0.85rem; cursor: pointer; font-family: 'Noto Sans TC', sans-serif; transition: background 0.2s; }
        .save-btn:hover { background: #8b7355; }
        .cancel-btn { padding: 0.45rem 1rem; background: transparent; color: #a89070; border: 1px solid #ddd3c4; border-radius: 8px; font-size: 0.85rem; cursor: pointer; font-family: 'Noto Sans TC', sans-serif; transition: all 0.15s; }
        .cancel-btn:hover { border-color: #8b7355; color: #5a4a3a; }
        .note-card { background: #fff; border: 1px solid #e8ddd0; border-radius: 12px; padding: 1.25rem 1.5rem; margin-bottom: 1rem; transition: box-shadow 0.2s; }
        .note-card:hover { box-shadow: 0 2px 12px rgba(44,36,22,0.08); }
        .note-meta { display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.75rem; font-size: 0.75rem; color: #a89070; }
        .note-source { display: inline-flex; align-items: center; gap: 0.3rem; padding: 0.15rem 0.5rem; background: #f0ebe4; border-radius: 4px; font-size: 0.7rem; }
        .note-body { color: #3a2e22; line-height: 1.8; font-size: 0.9rem; }
        .note-body h1, .note-body h2, .note-body h3 { font-family: 'Noto Serif TC', serif; color: #2c2416; margin-top: 1rem; }
        .note-body h2 { font-size: 1.05rem; }
        .note-body ul, .note-body ol { padding-left: 1.5rem; }
        .note-body li { margin-bottom: 0.25rem; }
        .note-body strong { color: #2c2416; }
        .note-body code { background: #f0ebe4; padding: 0.1rem 0.35rem; border-radius: 4px; font-size: 0.85rem; }
        .note-tags { display: flex; gap: 0.35rem; flex-wrap: wrap; margin-top: 0.75rem; }
        .note-tag { display: inline-flex; align-items: center; gap: 0.25rem; padding: 0.2rem 0.6rem; background: #f5f0ea; border-radius: 9999px; font-size: 0.72rem; color: #5a4a3a; }
        .tag-remove { cursor: pointer; color: #a89070; font-size: 0.8rem; line-height: 1; }
        .tag-remove:hover { color: #c0392b; }
        .note-actions { display: flex; gap: 0.5rem; margin-top: 0.75rem; padding-top: 0.5rem; border-top: 1px solid #f0e8dc; }
        .note-action { background: none; border: none; color: #a89070; cursor: pointer; font-size: 0.78rem; padding: 0.2rem 0.4rem; transition: color 0.15s; font-family: 'Noto Sans TC', sans-serif; }
        .note-action:hover { color: #8b7355; }
        .note-action.delete:hover { color: #c0392b; }
        .empty-notes { text-align: center; padding: 4rem 1rem; color: #a89070; }
        .empty-notes h2 { font-family: 'Noto Serif TC', serif; color: #2c2416; font-size: 1.2rem; margin-bottom: 0.5rem; }
        .empty-notes p { font-size: 0.9rem; margin-bottom: 1.5rem; }
        .inline-tag-input { display: inline-flex; align-items: center; gap: 0.3rem; }
        .inline-tag-field { padding: 0.15rem 0.5rem; border: 1px solid #ddd3c4; border-radius: 4px; font-size: 0.72rem; width: 80px; outline: none; font-family: 'Noto Sans TC', sans-serif; }
      `}</style>

      <div className="notes-page">
        <div className="notes-header">
          <button className="notes-back" onClick={() => router.push(`/book/${id}`)}>
            ← 返回書籍
          </button>
          <div className="notes-title">📝 筆記 — {bookTitle}</div>
        </div>

        <div className="notes-toolbar">
          <div className="tag-filters">
            <button
              className={`tag-filter ${filterTag === null ? "active" : ""}`}
              onClick={() => setFilterTag(null)}
            >
              全部 ({notes.length})
            </button>
            {allTags.map((tag) => (
              <button
                key={tag}
                className={`tag-filter ${filterTag === tag ? "active" : ""}`}
                onClick={() => setFilterTag(filterTag === tag ? null : tag)}
              >
                {tag} ({notes.filter((n) => n.tags.includes(tag)).length})
              </button>
            ))}
          </div>
          <button className="add-note-btn" onClick={() => setShowEditor(true)}>
            ＋ 新增筆記
          </button>
        </div>

        <div className="notes-content">
          {showEditor && (
            <div className="note-editor">
              <textarea
                className="note-textarea"
                placeholder="寫下你的筆記（支援 Markdown）…"
                value={newContent}
                onChange={(e) => setNewContent(e.target.value)}
              />
              <div className="editor-footer">
                <input
                  className="tag-input"
                  placeholder="標籤（逗號分隔，例如：重點, 第三章）"
                  value={newTagInput}
                  onChange={(e) => setNewTagInput(e.target.value)}
                />
                <div className="editor-actions">
                  <button
                    className="cancel-btn"
                    onClick={() => {
                      setShowEditor(false);
                      setNewContent("");
                      setNewTagInput("");
                    }}
                  >
                    取消
                  </button>
                  <button className="save-btn" onClick={handleCreate}>
                    儲存
                  </button>
                </div>
              </div>
            </div>
          )}

          {filteredNotes.length === 0 && !showEditor ? (
            <div className="empty-notes">
              <h2>{filterTag ? `沒有「${filterTag}」標籤的筆記` : "還沒有筆記"}</h2>
              <p>
                {filterTag
                  ? "試試其他標籤，或新增一則筆記"
                  : "點擊上方按鈕新增，或在 AI 對話中儲存回答為筆記"}
              </p>
            </div>
          ) : (
            filteredNotes.map((note) => (
              <div key={note.id} className="note-card">
                <div className="note-meta">
                  <div>
                    <span className="note-source">
                      {note.source === "ai_chat" ? "🤖 AI 對話" : "✍️ 手動"}
                    </span>
                    <span style={{ marginLeft: "0.5rem" }}>
                      {formatDate(note.created_at)}
                    </span>
                  </div>
                </div>

                {editingId === note.id ? (
                  <div>
                    <textarea
                      className="note-textarea"
                      value={editContent}
                      onChange={(e) => setEditContent(e.target.value)}
                    />
                    <div className="editor-actions" style={{ marginTop: "0.5rem" }}>
                      <button className="cancel-btn" onClick={() => setEditingId(null)}>
                        取消
                      </button>
                      <button
                        className="save-btn"
                        onClick={() => handleUpdate(note.id)}
                      >
                        儲存
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="note-body">
                    <ReactMarkdown>{note.content}</ReactMarkdown>
                  </div>
                )}

                <div className="note-tags">
                  {note.tags.map((tag) => (
                    <span key={tag} className="note-tag">
                      {tag}
                      <span
                        className="tag-remove"
                        onClick={() => handleRemoveTag(note.id, tag)}
                      >
                        ×
                      </span>
                    </span>
                  ))}
                  <span className="inline-tag-input">
                    <input
                      className="inline-tag-field"
                      placeholder="+ 標籤"
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          const val = (e.target as HTMLInputElement).value.trim();
                          if (val) {
                            handleAddTag(note.id, val);
                            (e.target as HTMLInputElement).value = "";
                          }
                        }
                      }}
                    />
                  </span>
                </div>

                <div className="note-actions">
                  <button
                    className="note-action"
                    onClick={() => {
                      setEditingId(note.id);
                      setEditContent(note.content);
                    }}
                  >
                    ✏️ 編輯
                  </button>
                  <button
                    className="note-action"
                    onClick={() => navigator.clipboard.writeText(note.content)}
                  >
                    📋 複製
                  </button>
                  <button
                    className="note-action delete"
                    onClick={() => handleDelete(note.id)}
                  >
                    🗑️ 刪除
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </>
  );
}
