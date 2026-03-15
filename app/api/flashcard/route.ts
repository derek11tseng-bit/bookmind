import { createClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SECRET_KEY!,
);

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

// GET: 取得需要複習的 flashcards
export async function GET(req: NextRequest) {
  const bookId = req.nextUrl.searchParams.get("bookId");

  let query = supabase
    .from("flashcards")
    .select("*, books(title)")
    .lte("next_review", new Date().toISOString())
    .order("next_review", { ascending: true });

  if (bookId) {
    query = query.eq("book_id", bookId);
  }

  const { data, error } = await query;

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data);
}

// POST: 用 AI 生成 flashcards
export async function POST(req: NextRequest) {
  try {
    const { bookId } = await req.json();

    if (!bookId) {
      return NextResponse.json({ error: "缺少 bookId" }, { status: 400 });
    }

    const { data: book, error: bookError } = await supabase
      .from("books")
      .select("title, file_uri")
      .eq("id", bookId)
      .single();

    if (bookError || !book?.file_uri) {
      return NextResponse.json({ error: "找不到書籍" }, { status: 404 });
    }

    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

    const result = await model.generateContent([
      {
        fileData: {
          mimeType: "application/pdf",
          fileUri: book.file_uri,
        },
      },
      {
        text: `你是一位專業的教育學家，擅長製作高效的學習記憶卡片。

請根據這本書的內容，生成 15-20 張 Flashcard（記憶卡片）。

要求：
1. 涵蓋書中最重要的概念、定義、公式和原理
2. 問題（front）要明確具體，不要太籠統
3. 答案（back）要精煉但完整，使用 Markdown 格式
4. 術語保留英文並加括號
5. 公式使用 LaTeX 格式
6. 難度分布：基礎概念 40%、進階理解 40%、應用分析 20%
7. 使用繁體中文

嚴格按照以下 JSON 格式回傳，不要包含任何其他文字：
[
  { "front": "問題內容", "back": "答案內容" }
]`,
      },
    ]);

    const raw = result.response.text();
    const startIdx = raw.indexOf("[");
    const endIdx = raw.lastIndexOf("]");

    if (startIdx === -1 || endIdx === -1) {
      throw new Error("AI 回傳格式錯誤");
    }

    const cards: { front: string; back: string }[] = JSON.parse(
      raw.substring(startIdx, endIdx + 1),
    );

    // 先刪除舊卡片再插入新的
    await supabase.from("flashcards").delete().eq("book_id", bookId);

    const rows = cards.map((c) => ({
      book_id: bookId,
      front: c.front,
      back: c.back,
      ease_factor: 2.5,
      interval: 0,
      repetitions: 0,
      next_review: new Date().toISOString(),
    }));

    const { error: insertError } = await supabase.from("flashcards").insert(rows);

    if (insertError) throw insertError;

    return NextResponse.json({ success: true, count: cards.length });
  } catch (error) {
    console.error("Flashcard generation error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "生成失敗" },
      { status: 500 },
    );
  }
}

// PATCH: 更新 flashcard 複習狀態 (SM-2 演算法)
export async function PATCH(req: NextRequest) {
  const { id, quality } = await req.json();

  // quality: 0-5 (0=完全不記得, 5=完美記住)
  if (!id || quality === undefined) {
    return NextResponse.json({ error: "缺少 id 或 quality" }, { status: 400 });
  }

  const { data: card, error: fetchError } = await supabase
    .from("flashcards")
    .select("*")
    .eq("id", id)
    .single();

  if (fetchError || !card) {
    return NextResponse.json({ error: "找不到卡片" }, { status: 404 });
  }

  // SM-2 演算法
  let { ease_factor, interval, repetitions } = card;

  if (quality >= 3) {
    // 答對
    if (repetitions === 0) {
      interval = 1;
    } else if (repetitions === 1) {
      interval = 6;
    } else {
      interval = Math.round(interval * ease_factor);
    }
    repetitions += 1;
  } else {
    // 答錯，重新開始
    repetitions = 0;
    interval = 0;
  }

  // 更新 ease factor
  ease_factor = Math.max(
    1.3,
    ease_factor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02)),
  );

  const nextReview = new Date();
  nextReview.setDate(nextReview.getDate() + interval);

  const { data, error } = await supabase
    .from("flashcards")
    .update({
      ease_factor,
      interval,
      repetitions,
      next_review: nextReview.toISOString(),
    })
    .eq("id", id)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data);
}
