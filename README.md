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
- Личный дневник прогресса — `silovoy-put.html` (данные сохраняются в localStorage браузера)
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

## Безопасность и публикация изменений

- После обновления репозитория запусти `SQL-all-tables.sql` в Supabase SQL Editor: скрипт удаляет старые широкие RLS-политики и оставляет только необходимые сайту права. Без этого шага действующая база данных останется с прежними уязвимыми политиками.
- Для Netlify-функций задай в настройках окружения `SVM_TOKEN_SECRET` (не менее 32 случайных символов), `SVM_TRAINER_PASSWORD_SALT` (случайная соль в hex) и `SVM_TRAINER_PASSWORD_HASH` (PBKDF2-SHA256, 310000 итераций; новый пароль — минимум 12 символов). Старый встроенный пароль отключён; вход в админку останется закрытым до установки этих переменных.
- Сгенерируй отдельный `SVM_KATYA_PROXY_TOKEN` и задай одинаковое значение в Netlify и Cloudflare Worker: это закрывает прямой публичный доступ к платному AI endpoint. После изменения кода перезадеплой Netlify-функции и Cloudflare Worker; GitHub Pages сам их не обновляет.
- Создавай код приглашения для каждого нового облачного кабинета через защищённую админку и передавай только нужному клиенту. Код одноразовый, привязан к email и действует 24 часа.
- Кабинеты, созданные до этой защиты, сохраняют прежние ключи. Проверь старые записи на подозрительные захваты; перед сбросом подозрительного кабинета сохрани данные, затем удали его в админке и создай новое приглашение.
- Старые страницы входа тренера перенаправляют в `admin.html`; небезопасная клиентская запись с GitHub PAT удалена. GitHub Pages не позволяет задавать HTTP security-заголовки — для CSP/HSTS и дополнительных заголовков нужен CDN или reverse proxy перед сайтом.
- Изображения вне первого кадра загружаются лениво; страницы чата получают профили одним запросом и последние сообщения пакетами, а обновление статуса присутствия больше не перезагружает список переписок.

Для генерации секретов локально (пароль вводится в текущем терминале, значения не сохраняются в репозитории):

```sh
node --input-type=module -e '
import { randomBytes, pbkdf2Sync } from "node:crypto";
import { createInterface } from "node:readline/promises";
const rl = createInterface({ input: process.stdin, output: process.stdout });
const password = await rl.question("Новый пароль админки: ");
rl.close();
const salt = randomBytes(32);
console.log("SVM_TOKEN_SECRET=" + randomBytes(64).toString("hex"));
console.log("SVM_KATYA_PROXY_TOKEN=" + randomBytes(64).toString("hex"));
console.log("SVM_TRAINER_PASSWORD_SALT=" + salt.toString("hex"));
console.log("SVM_TRAINER_PASSWORD_HASH=" + pbkdf2Sync(password, salt, 310000, 32, "sha256").toString("hex"));
'
```

## Лицензия

Тексты — ©2026 proxor69. Статьи на основе Русской Википедии — CC BY-SA 4.0.
