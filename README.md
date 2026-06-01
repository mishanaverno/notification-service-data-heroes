# Notification Preferences Service

REST-сервис на TypeScript/Node.js/PostgreSQL, который хранит дефолтные настройки уведомлений, пользовательские overrides, quiet hours и глобальные политики доставки.

Swagger UI доступен по `http://localhost:3001/docs`, а raw OpenAPI JSON по `http://localhost:3001/openapi.json`.

Поддерживаемые каналы в текущей реализации: `email`, `sms`, `push`.

## Что внутри

- `GET /users/:id/preferences` возвращает итоговые пользовательские настройки как merge дефолтов и overrides.
- `POST /users/:id/preferences` идемпотентно сохраняет точечные изменения предпочтений и quiet hours.
  `quietHours: null` снимает quiet hours у пользователя.
- `POST /evaluate` вычисляет `allow/deny` и объясняет причину решения.
- `GET /global-policies`, `POST /global-policies`, `DELETE /global-policies/:id` позволяют управлять глобальными политиками.
- `GET /health` и `GET /ready` можно использовать как liveness/readiness probes.

## Архитектура

Структура разделена на слои:

- `src/domain` содержит доменные типы, каталог типов уведомлений и правила quiet hours.
- `src/application` содержит use case-уровень: чтение/обновление предпочтений и evaluate-логику.
- `src/infrastructure` содержит PostgreSQL-репозитории, миграцию схемы и логгер.
- `src/api` содержит REST-обвязку и валидацию входа.

Ключевые решения:

- Дефолты хранятся в PostgreSQL и автоматически seedятся при старте.
- Изменение настроек реализовано через upsert, поэтому повтор одного и того же запроса сохраняет то же состояние.
- Quiet hours применяются только к marketing-уведомлениям; transactional-уведомления остаются доступными.
- Глобальные политики имеют приоритет выше пользовательских настроек.

## Запуск

## Быстрый локальный запуск через Docker Compose

```bash
docker compose up --build
```

После старта будут доступны:

- API: `http://localhost:3001`
- Swagger UI: `http://localhost:3001/docs`
- PostgreSQL: `localhost:5433`

Если у тебя уже занят `3001` или `5433`, можно переопределить `APP_PORT` и `POSTGRES_PORT`.

## Локальный запуск без Docker для сервиса

1. Поднять PostgreSQL:

```bash
docker compose up -d postgres
```

2. Установить зависимости:

```bash
npm install
```

3. Создать `.env` на основе `.env.example`.

   Если PostgreSQL запускается локально вне Docker, оставь `DATABASE_URL` с нужным host-port, например `5432`.

4. Запустить сервис:

```bash
npm run dev
```

Приложение само применит `db/schema.sql` при старте.

## Тесты

```bash
npm test
```

## Swagger

Для ручного тестирования API открой:

```bash
http://localhost:3001/docs
```
