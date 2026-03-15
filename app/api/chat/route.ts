import { createClient } from "@supabase/supabase-js";
import { NextRequest } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SECRET_KEY!,
);

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

export async function POST(req: NextRequest) {
  try {
    const { bookId, message, history } = await req.json();

    if (!bookId || !message) {
      return new Response(JSON.stringify({ error: "缺少 bookId 或 message" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    // 取得書籍的 file_uri
    const { data: book, error } = await supabase
      .from("books")
      .select("title, file_uri")
      .eq("id", bookId)
      .single();

    if (error || !book?.file_uri) {
      return new Response(JSON.stringify({ error: "找不到書籍或尚未上傳至 Gemini" }), {
        status: 404,
        headers: { "Content-Type": "application/json" },
      });
    }

    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

    // 組裝對話歷史
    const chatHistory = (history || []).map((msg: { role: string; content: string }) => ({
      role: msg.role === "user" ? "user" : "model",
      parts: [{ text: msg.content }],
    }));

    const chat = model.startChat({
      history: [
        {
          role: "user",
          parts: [
            {
              fileData: {
                mimeType: "application/pdf",
                fileUri: book.file_uri,
              },
            },
            {
              text: `你是一位專業的學術助教，負責回答關於《${book.title}》這本書的問題。

規則：
- 使用繁體中文回答
- 回答必須基於書中內容，如果書中沒有相關內容請誠實說明
- 引用書中概念時，標注章節或頁碼（如果能辨識）
- 關鍵術語保留英文並加括號
- 使用 Markdown 格式
- 公式使用 LaTeX 格式（行內 $，獨立 $$）
- 語氣專業但親切

請確認你已經閱讀了這本書，準備好回答問題。`,
            },
          ],
        },
        {
          role: "model",
          parts: [{ text: `好的，我已經仔細閱讀了《${book.title}》。請問你有什麼問題？` }],
        },
        ...chatHistory,
      ],
    });

    // 使用串流回覆
    const result = await chat.sendMessageStream(message);

    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        try {
          for await (const chunk of result.stream) {
            const text = chunk.text();
            if (text) {
              controller.enqueue(encoder.encode(`data: ${JSON.stringify({ text })}\n\n`));
            }
          }
          controller.enqueue(encoder.encode("data: [DONE]\n\n"));
          controller.close();
        } catch (err) {
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({ error: "生成回覆時發生錯誤" })}\n\n`),
          );
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  } catch (error) {
    console.error("Chat error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "對話失敗" }),
      { status: 500, headers: { "Content-Type": "application/json" } },
    );
  }
}
