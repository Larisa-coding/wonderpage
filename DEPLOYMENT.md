# Публикация позже

## Layero

В корне лежит `layero.json`. Layero ставит зависимости, выполняет `npm run build` (сайт в `dist` и сервер в `build/server.js`) и запускает `node build/server.js`. Процесс слушает `0.0.0.0` и порт из `PORT`, сам отдаёт страницы и `/api`. Ветку в проекте Layero поставьте ту, где этот файл есть: `cursor/wonderpage-studio-f620`, пока она не влита в `main`.

`ADMIN_PASSWORD` в переменных проекта перекрывает запасной пароль из `server/index.ts`. `PUBLIC_SITE_URL` — адрес сайта, если нужен верный sitemap.

База на диске контейнера не переживает новый деплой и долгий простой: Layero стирает файлы. Заявки до перезапуска сохраняются, как постоянное хранилище это не считайте. Секреты в репозиторий не кладите.

## Cloudflare позже

`wrangler deploy` в этой работе не запускался. База D1 и бакет R2 не создавались. `database_id` в `wrangler.toml` — заглушка `00000000-0000-0000-0000-000000000000`.

Ниже шаги для вашего аккаунта Cloudflare. Бесплатный тариф не безлимитный. Цифры сверены с документацией Cloudflare на декабрь 2026:

- Workers Free: 100 000 запросов в сутки на аккаунт, сброс в 00:00 UTC, 10 мс CPU на вызов. Запросы к статике не считаются. Источник: [Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/), [Workers limits](https://developers.cloudflare.com/workers/platform/limits/).
- D1 на Workers Free: 5 млн прочитанных строк и 100 000 записанных строк в сутки, 5 ГБ суммарно, до 10 баз. Сверх лимита запросы к D1 начинают отвечать ошибкой. Источник: [D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/).
- R2 Free, только Standard: 10 ГБ-месяц, 1 млн операций класса A и 10 млн класса B в месяц. Исходящий трафик не тарифицируется. Источник: [R2 pricing](https://developers.cloudflare.com/r2/pricing/).

10 мс CPU может не хватить на разбор большого видео. Если загрузка на worker упирается в CPU, это лимит тарифа, а не молчаливый успех. Платный тариф здесь не включался и не требуется для локальной работы.

## Когда решите выкладывать

1. `npm run build`.
2. В аккаунте Cloudflare создайте D1 с именем `wonderpage`. Подставьте настоящий `database_id` в `wrangler.toml`.
3. Примените миграцию сами: `npx wrangler d1 migrations apply wonderpage --remote`. Локально схема уже в `migrations/0001_init.sql`.
4. Секреты не в git: `npx wrangler secret put ADMIN_PASSWORD`. Туда же, через переменные worker, `PUBLIC_SITE_URL` и контакты (`TELEGRAM_CONTACT`, `VK_CONTACT`, `EMAIL_CONTACT`, `PHONE_CONTACT`).
5. R2 по желанию. Создайте бакет, раскомментируйте блок в `wrangler.toml`, binding `FILES`. Без него заявки живут, файлы — нет: API ответит 501.
6. Только после этого: `npx wrangler deploy`. Домен и DNS тоже на вашей стороне.
7. Откройте `/admin`, проверьте вход, создайте пробную заявку, опубликуйте страницу, откройте её в другом браузере.

Не обещайте клиентам вечное бесплатное хранение. Следите за суточными лимитами D1: каждая заявка и каждый просмотр страницы читают базу.

Локальный `npm run dev` после деплоя по-прежнему пишет в `.data/`, не в D1.
