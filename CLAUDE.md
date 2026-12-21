# Ситуационный центр

Персональная PWA на GitHub Pages: `https://quusha.github.io/center/`. Пользователь один, владелец. Язык интерфейса русский.

## Команды

| Команда | Что делает |
|---|---|
| `npm run dev` | dev-сервер с настоящим Firebase (нужна конфигурация в `src/data/firebase-config.ts`) |
| `npm run emulators` | эмуляторы Auth и Firestore (нужна Java 25+) |
| `npm run dev:emu` | dev-сервер, который ходит в эмуляторы |
| `npm test` | расчёты и импорт, Vitest |
| `npm run test:rules` | правила Firestore в эмуляторе |
| `npm run test:e2e` | сценарии Playwright против эмулятора |
| `npm run typecheck` | TypeScript, строгий режим |
| `npm run build` | сборка в `dist/` со строгой CSP |
| `npm run check:private` | проверка на секреты и приватные файлы |
| `node scripts/make-icons.mjs` | перерисовать значки PWA |

На этом компьютере: Java 25 в `C:\Program Files\Eclipse Adoptium\jdk-25*`, браузеры Playwright в `D:\ms-playwright` (на C: мало места), задавать `PLAYWRIGHT_BROWSERS_PATH=D:\ms-playwright`.

## Структура

```
src/
  domain/    чистые функции без React и Firebase: dates, money, habits, weight, goals, attention, format
  data/      Firebase, схемы zod, хранилище Store, импорт и экспорт
  features/  по папке на раздел: today, money, car, license, phd, weight, habits, more, auth
  ui/        шапка, меню, общие компоненты, тема
  content/   cars.json, phd-programs.json, steps.json, habit-presets.json
  app/       корень, маршруты на хэше (#/today), контекст
tests/rules  правила Firestore
tests/e2e    Playwright и вымышленный sample-backup.json
firestore.rules         боевые правила, OWNER_UID заменяет владелец
tests/e2e/firestore.dev.rules  правила только для эмулятора
```

## Правила, которые нельзя нарушать

### Приватность (ТЗ, раздел 3)
- В репозитории только код. Личных данных нет нигде: ни в коде, ни в истории git, ни в тестах, ни в снимках экрана, ни в сообщениях коммитов.
- Никогда не коммитить и не открывать без просьбы: `reference-app.html`, `*private*.json`, `*.pdf`, `.env*`, `*service-account*.json`, `.private-markers`.
- Тестовые данные только вымышленные.
- Сервисные ключи, токен Telegram, ключи ИИ никогда не попадают в клиент и в репозиторий. Веб-конфигурация Firebase не секрет и живёт только в `src/data/firebase-config.ts`.
- Никаких сторонних скриптов, шрифтов с CDN и аналитики. Шрифт Golos Text из `@fontsource`, собирается в проект.
- CSP в `vite.config.ts` (только для сборки). Новый внешний адрес добавлять туда осознанно.
- Текст пользователя выводить только как текст: никакого `dangerouslySetInnerHTML` и `innerHTML`.
- `quusha.github.io` общий origin с другими проектами владельца: не размещать там чужой код.
- Перед коммитом `npm run check:private`. Хук: `git config core.hooksPath .githooks`.

### Данные и синхронизация (раздел 5)
- Не ждать промис записи перед обновлением экрана: `store.put` не возвращает промис намеренно.
- Один документ на запись, id создаются на клиенте (`data/id.ts`), у записей `createdAt` и `updatedAt`, запись полей слиянием.
- Отметки привычек только через `store.mark` (поле `done.<habitId>`).
- Удаление через `removeWithUndo` (кнопка «Вернуть» 7 секунд).
- Операции: подписка на 13 месяцев плюс отдельная на все `save` и `take`.
- Даты только местные: `ds()` из `domain/dates.ts`. `toISOString()` для дат не использовать.

### Формулы (раздел 7)
- `calc`, `loan`, `ann`, `payAt`, `exAt`, `score`, `streak`, `missed`, `wt` перенесены из эталона. Менять нельзя, контрольные примеры в `src/domain/money.test.ts` обязаны проходить.

### Тексты и дизайн (раздел 9)
- Без длинного и среднего тире в интерфейсе, фразы короткие, без канцелярита и восклицаний.
- Числа и даты `ru-RU`, деньги с ₸ (`domain/format.ts`).
- Ширина от 360 px без горизонтальной прокрутки, поля от 16 px, кнопки от 44 px, видимый фокус, цвет не единственный признак статуса.
- Вес: никаких калорий, голодания, штрафов и стыдящих слов. Правила безопасности в `domain/weight.ts`.

## Порядок работы
- Этапы из ТЗ (раздел 10). После каждого этапа показать результат и ждать «дальше».
- Не создавать аккаунты, не вводить пароли, не подключать платные тарифы: это делает владелец.
