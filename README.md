# СВМ (svm.ru) — Связь Старого и Нового

Сайт статей: гири, турник, собственный вес, современные подходы — без догм и без мишуры.
Девиз: «Сила — это дисциплина». Маскот и консультант — Катя.

## Адрес

- Сайт: `https://proxor69.github.io/svm/` (репозиторий `proxor69/svm`, ветка `master` → GitHub Pages)
- Отдельный домен `svm.ru` пока не подключён (нужна покупка домена + DNS на GitHub Pages)

## Страницы

- Главная — `index.html`
- Статьи (50 материалов) — `index.html#articles`
- Тест — `test-sport.html`
- Бодибилдинг — `bodybuilding.html`
- Сила хвата — `grip.html`
- Нормативы ЕВСК — `normativy.html`, проверка разряда — `evsk-check.html`
- Рейтинг — `sy11.html`, питание — `food.html`, герои — `geroi.html`, зал легенд — `legends.html`, хоккей — `hockey.html`
- Видео — `aliom.html`, результаты — `results.html`
- Сообщество — `community.html`, мессенджер «Филин» — `messenger.html`, кабинет — `room.html`, об авторе — `about.html`

## Как запустить локально

```bash
python -m http.server 8000
```

и открыть `http://localhost:8000/`.

## Виджеты

- `sidebar.js` — левая вкладка «Разделы» со списком всех страниц (подключается ко всем публичным страницам)
- `katya-chat.js` + `katya-kb.js` + `katya-ai-config.js` — чат с Катей (кнопка в правом нижнем углу). Отвечает по базе знаний сайта; ИИ подключается через `katya-ai-config.js` (см. `supabase/functions/katya/README.md`)

## SEO

- `sitemap.xml` — карта сайта, `robots.txt` — индексация
- На всех публичных страницах: `title`, `description`, `canonical`, Open Graph / Twitter-карточки, на главной — JSON-LD (`WebSite`, `Organization`)
- Превью для соцсетей: `img/og-katya.jpg` (главная), `img/og-svm.jpg`

## Лицензия

Тексты — ©2026 proxor69. Статьи на основе Русской Википедии — CC BY-SA 4.0.
