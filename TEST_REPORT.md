# Test report

Команды прогнаны 9 декабря 2026, около 12:17 (Asia/Irkutsk). Машина в UTC, vitest написал `Start at 04:17:54`.

## `npm run typecheck`

`tsc -p tsconfig.json`, `tsconfig.server.json`, `tsconfig.worker.json`. Код выхода 0. Сообщений об ошибках не было.

## `npm run lint`

`eslint .` Код выхода 0. Замечаний не напечатал.

## `npm run test`

Vitest 3.2.7. Код выхода 0.

- `tests/api.test.ts` — 7 тестов, 214 ms
- `tests/demos.test.ts` — 1 тест, 8 ms
- `tests/domain.test.ts` — 10 тестов, 7 ms

Итого 3 файла, 18 тестов. Во время API-тестов Node напечатал `ExperimentalWarning: SQLite is an experimental feature`.

## `npm run build`

Vite 6.4.6, `built in 1.44s`, код выхода 0. В выдаче есть кириллические файлы Manrope и Cormorant Garamond.

## Браузер, отдельно от npm

Headless Chrome против `npm run dev` (Vite `127.0.0.1:5173`, API `127.0.0.1:8787`). Проверено 9 декабря 2026, около 12:15 (Asia/Irkutsk).

Горизонтального переполнения не было на `/`, `/catalog`, `/order`, `/demo/letter` при ширине 360, 390, 430, 768, 1024 и 1440.

Открылись и прошли шаг: письмо (конверт), квест до финала, дверца адвента, соло-квиз, одна пара Санты, галочка марафона после перезагрузки, квиз романтического примера. Заголовки семьи, друзей и итогов года на месте.

Заявка на открытку сохранилась, на экране был номер `WP-2026-7DZEEW`. Повторная отправка при оборванном `POST /api/orders` не показала номер и предложила Telegram.

Вход в админку открыл сводку. Черновик после предпросмотра опубликовался (`v4uyqb7m4w27`). `/p/v4uyqb7m4w27` показал заголовок подарка, не заглушку.

Это ручной прогон, не часть `npm test`.

## Повтор после правки запуска

9 декабря 2026, около 12:52 (Asia/Irkutsk). `npm run check` вышел с кодом 0: typecheck, lint, test, build. Vitest: 4 файла, 20 тестов (`tests/static.test.ts` добавил 2). Сборка Vite 6.4.6, `built in 1.87s`. Браузер повторно не гонялся.
