# ЧекЦены (market_camera)

MVP Android-приложение для учёта цен по бумажным чекам: on-device OCR (ML Kit), rule-based парсер, SQLite, графики и сравнение цен по магазинам.

## Стек

- Expo SDK 52 + React Native + Expo Router
- `@react-native-ml-kit/text-recognition` (требует development build)
- `expo-sqlite`, `expo-camera`, `expo-notifications`
- Firebase Analytics + Crashlytics (опционально, через `google-services.json`)

## Быстрый старт

```bash
npm install
npm test
npx expo prebuild --platform android
npx expo run:android
```

**Expo Go не поддерживает ML Kit** — используйте `expo run:android` или EAS Build (`eas build --profile development`).

**Web** (`npm start` → `w`): UI открывается в браузере для отладки, но камера и OCR работают только на Android.

## Firebase

1. Создайте проект в [Firebase Console](https://console.firebase.google.com/).
2. Добавьте Android-приложение с package `com.marketcamera.receiptprices`.
3. Скачайте `google-services.json` в корень проекта.
4. Пересоберите: `npx expo prebuild --clean && npx expo run:android`.

Без `google-services.json` приложение работает; аналитика и Crashlytics отключены.

## Конфигурация MVP

См. [`src/config/defaults.ts`](src/config/defaults.ts) — порог fuzzy-match, уведомления, лимит кадров.

## Тесты парсера

```bash
npm test
```

15 синтетических fixtures в `tests/parser/fixtures/`.

## Экспорт данных

Настройки → «Экспорт JSON» (`schemaVersion: 1`).
