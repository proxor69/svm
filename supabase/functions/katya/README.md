# ИИ для Кати (необязательно)

Виджет Кати работает и без ИИ: он ищет ответ в базе знаний сайта (`katya-kb.js`).
Чтобы Катя отвечала через нейросеть, нужен прокси, который хранит ключ на сервере.
Сайт уже на Supabase (см. `config.js`), поэтому используем Supabase Edge Function `katya`.

## Что нужно

1. **Бесплатный ключ нейросети** (любой OpenAI-совместимый провайдер):
   - Groq — https://console.groq.com/keys (бесплатный лимит, модель `llama-3.3-70b-versatile`);
   - или OpenRouter — https://openrouter.ai/keys (бесплатные модели, например `meta-llama/llama-3.3-70b-instruct:free`);
   - или DeepSeek — https://platform.deepseek.com (платно, недорого, модель `deepseek-chat`).
2. **Доступ к проекту Supabase** `krjrbrhiwdtdlztsiydg.supabase.co`.

## Шаги (5 минут, всё через сайт Supabase, без CLI)

1. Войди в https://supabase.com/dashboard → проект `krjrbrhiwdtdlztsiydg`.
2. Слева **Edge Functions** → **Deploy a new function** → **Via editor**.
3. Имя функции: `katya`.
4. Удали шаблон и вставь код из файла `supabase/functions/katya/index.ts`.
5. Нажми **Deploy**.
6. Открой **Edge Functions → katya → Settings**:
   - **Secrets**: добавь `AI_API_KEY` = твой ключ провайдера.
   - Если провайдер не Groq — добавь ещё `AI_API_URL` и `AI_MODEL`:
     - OpenRouter: `AI_API_URL` = `https://openrouter.ai/api/v1/chat/completions`, `AI_MODEL` = `meta-llama/llama-3.3-70b-instruct:free`
     - DeepSeek: `AI_API_URL` = `https://api.deepseek.com/chat/completions`, `AI_MODEL` = `deepseek-chat`
   - Для вызова без токена пользователя выключи **Enforce JWT verification** (или передавай в `katya-ai-config.js` `proxyHeaders: { apikey: "...", Authorization: "Bearer ..." }`).
7. Скопируй URL функции — он выглядит так:
   `https://krjrbrhiwdtdlztsiydg.supabase.co/functions/v1/katya`
8. Вставь его в `katya-ai-config.js` в поле `proxy` и запуши сайт.

После этого Катя начнёт отвечать через ИИ (с опорой на фрагменты сайта), а при недоступности ИИ автоматически вернётся к ответам по базе сайта.

## Альтернатива без Supabase (ключ виден в коде страницы)

В `katya-ai-config.js` можно вместо `proxy` заполнить `endpoint`, `key`, `model` — тогда браузер будет ходить к провайдеру напрямую. Проще, но любой посетитель сможет увидеть ключ в исходниках страницы. Для маленького сайта допустимо, если ключ бесплатный и с лимитами.
