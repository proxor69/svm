// Supabase Edge Function «katya» — прокси к нейросети для чата Кати на сайте СВМ.
// Ключ нейросети хранится в секретах Supabase (AI_API_KEY) и не попадает в код страницы.
//
// Переменные окружения (Secrets):
//   AI_API_KEY  — ключ провайдера (обязательно)
//   AI_API_URL  — OpenAI-совместимый endpoint (по умолчанию Groq: https://api.groq.com/openai/v1/chat/completions)
//   AI_MODEL    — модель (по умолчанию llama-3.3-70b-versatile)
//
// Запрос от сайта: POST { "messages": [{role, content}, ...] }
// Ответ: { "answer": "текст" }

const corsHeaders: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json; charset=utf-8" },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "method not allowed" }, 405);

  try {
    const body = await req.json().catch(() => null);
    const raw = body && Array.isArray(body.messages) ? body.messages : null;
    if (!raw || !raw.length) return json({ error: "messages required" }, 400);

    const messages = raw.slice(-14).map((m: any) => ({
      role: m && (m.role === "assistant" || m.role === "system") ? m.role : "user",
      content: String((m && m.content) || "").slice(0, 8000),
    }));

    const apiUrl = Deno.env.get("AI_API_URL") || "https://api.groq.com/openai/v1/chat/completions";
    const apiKey = Deno.env.get("AI_API_KEY") || "";
    const model = Deno.env.get("AI_MODEL") || "llama-3.3-70b-versatile";
    if (!apiKey) return json({ error: "AI_API_KEY secret is not set" }, 500);

    const r = await fetch(apiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": "Bearer " + apiKey },
      body: JSON.stringify({ model, messages, max_tokens: 500, temperature: 0.5 }),
    });

    if (!r.ok) {
      const t = await r.text().catch(() => "");
      return json({ error: "ai " + r.status, detail: t.slice(0, 300) }, 502);
    }

    const d = await r.json();
    const answer = d?.choices?.[0]?.message?.content?.trim();
    if (!answer) return json({ error: "empty answer" }, 502);
    return json({ answer });
  } catch (e) {
    return json({ error: String(e) }, 500);
  }
});
