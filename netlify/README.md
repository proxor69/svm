# Прокси Кати на Netlify (без ECH)

Зачем: Cloudflare Workers (`*.workers.dev`) отдают в DNS-записи HTTPS `ech=…`, и в российских сетях
браузеры (Chrome, встроенный Chromium) получают `ERR_CONNECTION_RESET` при подключении к такому хосту.
`*.netlify.app` работает без ECH, поэтому страница сайта ходит в функцию Netlify, а уже она — в
Cloudflare Worker `svm-katya` (Workers AI, Llama).

Схема: сайт `https://proxor69.github.io` → `https://svm-katya-proxy.netlify.app/.netlify/functions/katya`
→ `https://svm-katya.proxor69.workers.dev` → `@cf/meta/llama-3.3-70b-instruct-fp8-fast`.

## Состав

- `netlify/functions/katya.mjs` — функция-прокси: CORS только для `https://proxor69.github.io` и
  `http://127.0.0.1:*` / `http://localhost:*`, лимит 40 запросов за 10 минут на IP клиента
  (`x-nf-client-connection-ip`), пересылает JSON `{ messages, max_tokens, temperature, model? }`
  на воркер с заголовком `Origin: https://proxor69.github.io` и возвращает `{ content, model }`.
- `cloudflare/katya-worker.js` — воркер с привязкой Workers AI (секретов в коде нет);
  лимит воркера поднят до 600 за 10 минут на IP, т. к. запросы к нему приходят с IP Netlify.

URL прокси прописан в `katya-ai-config.js` (`KATYA_AI.proxy`).

## Как передеплоить

Нужен личный токен Netlify (User settings → Applications → Personal access tokens) и netlify-cli:

```
netlify deploy --prod --dir <папка с index.html> --functions netlify/functions --site 4b76daff-c423-45c7-abf8-c8ecc1565a34 --auth <токен>
```

Сайт Netlify: `svm-katya-proxy` (id `4b76daff-c423-45c7-abf8-c8ecc1565a34`).
Внимание: у нового сайта была включена SSO-защита — её отключили через API
(`PATCH /api/v1/sites/{id}` с `{"sso_login": false, "password": null}`).
