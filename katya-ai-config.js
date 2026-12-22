// Настройки ИИ-слоя для Кати (Cloudflare Workers AI, Llama 3.3 70B).
// Запросы идут через прокси без ECH — услуга Netlify Function (папка netlify/ в репозитории),
// которая пересылает их в Cloudflare Worker cloudflare/katya-worker.js (Workers AI).
// Прямой workers.dev не используется: в российских сетях он часто режется вместе с ECH.
// Ключей и токенов в странице нет: токен хранится только в привязке Workers AI на Cloudflare.
window.KATYA_AI = {
  proxy: "https://svm-katya-proxy.netlify.app/.netlify/functions/katya",
  endpoint: "",
  key: "",
  model: "",
  proxyHeaders: {}
};
