// Настройки ИИ-слоя для Кати.
// Пока поля пустые — Катя отвечает только по базе сайта (katya-kb.js).
//
// Вариант 1 (проще всего): OpenRouter по ключу. Ключ виден в коде страницы — для маленького сайта
// это допустимо, если ключ бесплатный и с лимитами. Получить ключ: https://openrouter.ai/keys
// (можно войти через GitHub). Бесплатная модель, например: meta-llama/llama-3.3-70b-instruct:free
window.KATYA_AI = {
  proxy: "",            // URL прокси-функции Supabase Edge Function (вариант с секретным ключом на сервере)
  endpoint: "",         // например "https://openrouter.ai/api/v1/chat/completions"
  key: "",              // сюда вставь ключ OpenRouter (sk-or-v1-...)
  model: "",            // например "meta-llama/llama-3.3-70b-instruct:free"
  proxyHeaders: {}      // доп. заголовки для прокси (обычно не нужны)
};

// Вариант 2 (ключ спрятан на сервере): Supabase Edge Function.
// Как развернуть — см. supabase/functions/katya/README.md.
// Потом впиши URL функции в proxy, например:
// proxy: "https://<твой-проект>.supabase.co/functions/v1/katya"
