// Настройки ИИ-слоя для Кати.
// Понадобится, только если хочешь, чтобы Катя отвечала через нейросеть, а не только по базе сайта.
//
// Вариант 1 (рекомендуется): прокси-функция Supabase Edge Function.
//   URL: <SUPABASE_URL>/functions/v1/katya (разворачивается по инструкции supabase/functions/katya/README.md).
//   Ключ нейросети хранится в секретах Supabase и не виден посетителям.
// Вариант 2 (проще, но ключ виден в коде страницы): прямой OpenAI-совместимый endpoint + ключ.
window.KATYA_AI = {
  proxy: "",            // например "https://krjrbrhiwdtdlztsiydg.supabase.co/functions/v1/katya"
  endpoint: "",         // например "https://api.groq.com/openai/v1/chat/completions"
  key: "",              // API-ключ (только для Варианта 2)
  model: "",            // например "llama-3.3-70b-versatile" (для Варианта 2)
  proxyHeaders: {}      // доп. заголовки для прокси (например, apikey)
};
