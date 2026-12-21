# Ситуационный центр

Личная панель целей: что сделать сегодня, что отстаёт, где цели мешают друг другу. PWA работает без интернета, данные синхронизируются между устройствами через Firebase Firestore.

В репозитории только код. Данные хранятся в Firestore и на устройствах владельца, правила базы пускают один аккаунт.

## Запуск

```sh
npm ci
npm run emulators   # нужна Java 25+
npm run dev:emu     # http://localhost:5173/center/
```

Тесты: `npm test`, `npm run test:rules`, `npm run test:e2e`. Подробности в `CLAUDE.md`.

## Публикация

GitHub Actions при push в `main`: проверка на секреты, тесты, сборка, GitHub Pages.
