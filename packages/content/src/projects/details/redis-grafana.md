---
features:
  - Legacy Python TCP-to-RedisTimeSeries daemon rewritten in Rust (tokio) with multiplexed TS.MADD batching and dual-port TCP modes
  - Verified on 430 live channels: Docker image 230 MB → 20.4 MB, RSS 37.5 MiB → ~4.1 MiB (~9× less), CPU ~32× less at 1 Hz and ~20× less at 10 Hz
  - Startup schema sync for 430 channels (2,150 series / 1,720 compaction rules) cut from 2,217 ms to 92–160 ms, with 430× fewer Redis round-trips per tick
  - Automatic reconnects, hot POST /reload for channel updates, GET /health readiness, and Prometheus /metrics
  - FastAPI backend (services/redis-api) and React Telemetry Controller with a read-only view without login, Keycloak RBAC for edits, and backup/restore
  - Grafana 11.4 dashboards connected to Redis Stack TimeSeries with shared Keycloak SSO
featuresRu:
  - Демон TCP → RedisTimeSeries переписан с Python на Rust (tokio) с пакетной записью TS.MADD и двухпортовыми режимами TCP
  - Проверено на 430 каналах: Docker-образ 230 МБ → 20,4 МБ, RSS 37,5 МиБ → ~4,1 МиБ (~9× меньше), CPU ~32× меньше при 1 Гц и ~20× меньше при 10 Гц
  - Стартовая синхронизация схемы для 430 каналов (2 150 рядов / 1 720 правил агрегации) ускорилась с 2 217 мс до 92–160 мс, число round-trip в Redis на тик снизилось в 430 раз
  - Автопереподключение, горячий POST /reload для обновления каналов, GET /health и метрики Prometheus /metrics
  - Бэкенд FastAPI (services/redis-api) и веб-контроллер на React: просмотр без входа, редактирование и бэкап/восстановление по ролям Keycloak RBAC
  - Дашборды Grafana 11.4 поверх Redis Stack TimeSeries с общим входом через Keycloak SSO
stack:
  - Rust
  - Tokio
  - Redis TimeSeries
  - Grafana
  - FastAPI
  - Python
  - React
  - TypeScript
  - Keycloak
  - Prometheus
---

## The problem

A TCP telemetry server streams hundreds of accelerator channels continuously. The values must be ingested, compacted into retention windows, and displayed in Grafana without dropping samples, burning CPU, or requiring restarts whenever channel retention settings change.

## How it works

Now integrated into the [BINP Control Workspace](/p/binp-platform), the pipeline splits cleanly into three parts:

- **Rust Telemetry Resender (`services/resender`):** Replaced the legacy Python collector with an async Rust daemon (`tokio`) supporting `subscr`, `broadcast`, and `dual` TCP modes, multiplexed `TS.MADD` batching, automatic reconnects, hot `POST /reload`, `GET /health`, and Prometheus `/metrics`. Benchmarked on 430 channels (2,150 series, 1,720 compaction rules):
  - Docker image: **230 MB → 20.4 MB**
  - Memory (RSS): **37.5 MiB → ~4.1 MiB** (~9× less)
  - CPU: **~32× less at 1 Hz** (12.7% → 0.39%) and **~20× less at 10 Hz** (83.1% → 4.11%)
  - Startup schema sync: **2,217 ms → 92–160 ms** (14–24× faster), with 430× fewer Redis round-trips per tick.
- **Telemetry Controller (`services/redis-api` + React):** Migrated to FastAPI with Keycloak RBAC. Operators inspect 430 channels, backups, Redis keys, and logs read-only without signing in, while admins edit retention/reduction rules and trigger hot reloads.
- **Redis Stack TimeSeries + Grafana 11.4:** Stores raw and compacted windows and renders real-time dashboards with shared SSO.

## Stack and why

- **Rust + Tokio.** Predictable low-latency TCP ingestion with minimal memory and CPU footprint.
- **Redis Stack TimeSeries.** High-throughput `TS.MADD` writes and built-in compaction rules.
- **FastAPI + React + Keycloak.** Clean read-only visibility without login paired with role-gated administration.
- **Grafana 11.4.** Real-time dashboards without custom charting code.

## Status

Internal work system at BINP. The source is private, so there are no public links.

<!-- ru -->

## Задача

TCP-сервер телеметрии непрерывно передаёт сотни каналов ускорителя. Значения нужно принимать, агрегировать по окнам хранения и показывать в Grafana без потерь, лишней нагрузки на CPU и перезапусков при изменении настроек каналов.

## Как это работает

В составе платформы [BINP Control Workspace](/ru/p/binp-platform) конвейер разделён на три части:

- **Ресендер телеметрии на Rust (`services/resender`):** Заменил прежний Python-демон на асинхронный сервис на Rust (`tokio`) с режимами TCP `subscr`/`broadcast`/`dual`, пакетной записью `TS.MADD`, автопереподключением, горячим `POST /reload`, `GET /health` и метриками Prometheus `/metrics`. Замеры на 430 каналах (2 150 рядов, 1 720 правил агрегации):
  - Docker-образ: **230 МБ → 20,4 МБ**
  - Память (RSS): **37,5 МиБ → ~4,1 МиБ** (~9× меньше)
  - CPU: **~32× меньше при 1 Гц** (12,7% → 0,39%) и **~20× меньше при 10 Гц** (83,1% → 4,11%)
  - Стартовая синхронизация схемы: **2 217 мс → 92–160 мс** (в 14–24 раза быстрее) и в 430 раз меньше round-trip в Redis на тик.
- **Контроллер телеметрии (`services/redis-api` + React):** Переведён на FastAPI с Keycloak RBAC. Просмотр 430 каналов, бэкапов, ключей Redis и логов доступен без входа в режиме просмотра, а сохранение правил и управление сервисом доступны администраторам.
- **Redis Stack TimeSeries + Grafana 11.4:** Хранение сырых и агрегированных окон и дашборды реального времени с общим SSO.

## Стек и почему

- **Rust + Tokio.** Предсказуемый приём TCP-потока с минимальным потреблением памяти и CPU.
- **Redis Stack TimeSeries.** Быстрая пакетная запись `TS.MADD` и встроенные правила прореживания.
- **FastAPI + React + Keycloak.** Просмотр без входа и ролевой доступ для администрирования.
- **Grafana 11.4.** Дашборды реального времени без написания графиков с нуля.

## Статус

Внутренняя рабочая система ИЯФ СО РАН. Исходники закрыты, поэтому публичных ссылок нет.
