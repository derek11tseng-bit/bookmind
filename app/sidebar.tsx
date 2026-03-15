"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { FiBook, FiUpload, FiRefreshCw, FiMenu, FiX } from "react-icons/fi";

const NAV_ITEMS = [
  { href: "/", icon: FiBook, label: "我的書庫" },
  { href: "/upload", icon: FiUpload, label: "上傳 PDF" },
  { href: "/review", icon: FiRefreshCw, label: "複習 Flashcard" },
];

export function Sidebar() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  return (
    <>
      <style>{`
        .sidebar { width: 240px; background: #2c2416; color: #f5ede0; display: flex; flex-direction: column; position: fixed; top: 0; left: 0; bottom: 0; z-index: 100; transition: transform 0.3s ease; }
        .sidebar-logo { padding: 1.5rem 1.25rem; border-bottom: 1px solid rgba(255,255,255,0.08); }
        .sidebar-logo h1 { font-family: 'Noto Serif TC', serif; font-size: 1.2rem; font-weight: 600; margin: 0; }
        .sidebar-logo p { font-size: 0.72rem; color: #c8b89a; margin: 0.2rem 0 0; }
        .sidebar-nav { flex: 1; padding: 0.75rem; display: flex; flex-direction: column; gap: 0.2rem; }
        .nav-link { display: flex; align-items: center; gap: 0.7rem; padding: 0.65rem 0.9rem; border-radius: 10px; color: #c8b89a; text-decoration: none; font-size: 0.88rem; transition: all 0.15s; }
        .nav-link:hover { background: rgba(255,255,255,0.08); color: #f5ede0; }
        .nav-link.active { background: rgba(255,255,255,0.12); color: #f5ede0; font-weight: 500; }
        .nav-link svg { flex-shrink: 0; }
        .sidebar-footer { padding: 0.75rem 1.25rem; border-top: 1px solid rgba(255,255,255,0.08); font-size: 0.68rem; color: #8b7355; }
        .main-area { margin-left: 240px; min-height: 100vh; }
        .mobile-bar { display: none; }
        .overlay { display: none; }

        @media (max-width: 768px) {
          .sidebar { transform: translateX(-100%); }
          .sidebar.open { transform: translateX(0); }
          .main-area { margin-left: 0 !important; }
          .mobile-bar { display: flex; align-items: center; gap: 0.6rem; padding: 0.65rem 1rem; background: #2c2416; color: #f5ede0; position: sticky; top: 0; z-index: 50; }
          .mobile-bar button { background: none; border: none; color: #f5ede0; cursor: pointer; padding: 0.2rem; display: flex; }
          .mobile-bar h1 { font-family: 'Noto Serif TC', serif; font-size: 1rem; font-weight: 600; margin: 0; }
          .overlay.open { display: block; position: fixed; inset: 0; background: rgba(0,0,0,0.5); z-index: 99; }
          .sidebar .close-btn { display: flex; position: absolute; top: 1rem; right: 1rem; background: none; border: none; color: #c8b89a; cursor: pointer; font-size: 1.2rem; }
        }

        @media (min-width: 769px) {
          .sidebar .close-btn { display: none; }
        }
      `}</style>

      {/* Mobile header */}
      <div className="mobile-bar">
        <button onClick={() => setOpen(true)}>
          <FiMenu size={22} />
        </button>
        <h1>📚 BookMind</h1>
      </div>

      {/* Overlay */}
      <div
        className={`overlay ${open ? "open" : ""}`}
        onClick={() => setOpen(false)}
      />

      {/* Sidebar */}
      <aside className={`sidebar ${open ? "open" : ""}`}>
        <button className="close-btn" onClick={() => setOpen(false)}>
          <FiX size={20} />
        </button>
        <div className="sidebar-logo">
          <h1>📚 BookMind</h1>
          <p>AI 讀書筆記助手</p>
        </div>

        <nav className="sidebar-nav">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`nav-link ${pathname === item.href ? "active" : ""}`}
              onClick={() => setOpen(false)}
            >
              <item.icon size={18} />
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="sidebar-footer">BookMind v0.2</div>
      </aside>
    </>
  );
}
