---
features:
  - Unified monorepo consolidating four separate BINP accelerator tools under one portal and shared navigation
  - Shared design system (@binp/ui) with RU/EN localization, light/dark themes, and cross-subdomain preferences
  - Shared Keycloak OIDC single sign-on and JWT role-based access control (@binp/auth and Python shared-auth)
  - Four React + TypeScript + Vite web apps: Portal, DB Plots (ECharts), DB Configs (FastAPI), and Telemetry Controller + Grafana 11.4
  - High-throughput Rust telemetry resender feeding Redis Stack TimeSeries, plus deterministic VEPP-2000 simulators for offline development
  - Self-contained production Docker Compose kit with TLS 1.2/1.3 Nginx reverse proxy, internal CA tooling, and GitHub Actions CI
featuresRu:
  - Единый монорепозиторий, объединивший четыре разрозненных инструмента ИЯФ под общим порталом и навигацией
  - Общая дизайн-система (@binp/ui) с локализацией RU/EN, светлой/тёмной темами и общими настройками между поддоменами
  - Единый вход через Keycloak OIDC и ролевой доступ по JWT (@binp/auth и Python shared-auth)
  - Четыре веб-приложения на React + TypeScript + Vite: Портал, DB Plots (ECharts), DB Configs (FastAPI) и Контроллер телеметрии + Grafana 11.4
  - Высокопроизводительный ресендер телеметрии на Rust для Redis Stack TimeSeries и детерминированные симуляторы ВЭПП-2000 для локальной разработки
  - Самодостаточный продовый комплект Docker Compose с Nginx TLS 1.2/1.3, генератором внутреннего CA и CI в GitHub Actions
stack:
  - React
  - TypeScript
  - Vite
  - Tailwind
  - ECharts
  - FastAPI
  - Rust
  - Tokio
  - PostgreSQL
  - Redis TimeSeries
  - Grafana
  - Keycloak
  - Nginx
  - Docker Compose
---

## The problem

Four internal BINP tools for accelerator configuration, archive plotting, and live telemetry had grown up as separate repositories with different UIs, separate auth setups, and duplicate deployment notes. Maintaining and onboarding new services meant repeating the same plumbing every time.

## How it works

All four web apps now live in one workspace with a shared UI library (`@binp/ui`), shared Keycloak SSO and JWT role checks (`@binp/auth` on the frontend, `shared-auth` in Python), and consistent RU/EN localization and light/dark themes synced across subdomains:

- **BINP Portal** — unified launcher with live infrastructure status for all 7 services: green/amber/red pills with 30-second auto-refresh, the Rust resender's live channel count and batch latency, and clear Read-only mode / No login required access badges.
- **[db-plots](/p/db-plots)** — ECharts time-series archive plotter with tablet-tuned rendering and six analysis modes including FFT spectrum.
- **[db-configs](/p/db-configs)** — PostgreSQL configuration browser and editor backed by FastAPI, readable without login, with Keycloak RBAC for edits.
- **[redis-grafana](/p/redis-grafana)** — Rust telemetry resender, FastAPI channel controller, Redis Stack TimeSeries, and Grafana 11.4 dashboards.

For offline work without touching live accelerator hardware, a local Docker Compose stack ships with deterministic VEPP-2000 archive and TCP stream simulators. Production ships as a clean Docker Compose kit with Nginx TLS 1.2/1.3 termination, internal CA scripts, and CI covering frontend, Python, and Rust targets.

## Stack and why

- **pnpm monorepo + `@binp/ui` + `@binp/auth`.** One design system, one OIDC client, and one typecheck/build pipeline across all four apps.
- **FastAPI + Rust.** Typed Python APIs for configuration and management endpoints; Rust with Tokio for the always-on TCP telemetry ingest daemon.
- **Docker Compose + Nginx TLS 1.2/1.3.** Repeatable local simulation and production deployment with clear environment boundaries.

## Status

Internal work platform at BINP. The repository is private, so there are no public links.

<!-- ru -->

## Задача

Четыре внутренних инструмента ИЯФ для конфигураций ускорителя, архивных графиков и потоковой телеметрии развивались как отдельные репозитории с разными интерфейсами, отдельной авторизацией и дублирующимися инструкциями по деплою. Сопровождать и развивать их по отдельности становилось всё дороже.

## Как это работает

Все четыре веб-приложения объединены в одном монорепозитории с общей библиотекой интерфейса (`@binp/ui`), единым входом Keycloak SSO и проверкой ролей JWT (`@binp/auth` на фронтенде и `shared-auth` в Python), а также синхронизацией языка RU/EN и темы между поддоменами:

- **Портал ИЯФ** — единый лаунчер с живым статусом инфраструктуры всех 7 сервисов: зелёные/жёлтые/красные индикаторы с автообновлением каждые 30 секунд, число каналов и задержка батча Rust-ресендера в реальном времени и понятные бейджи «Режим просмотра» и «Без входа».
- **[db-plots](/ru/p/db-plots)** — просмотр архивных временных рядов на ECharts с оптимизацией под планшеты и шестью режимами анализа, включая спектр FFT.
- **[db-configs](/ru/p/db-configs)** — браузер и редактор конфигураций PostgreSQL на FastAPI: просмотр без входа и редактирование по ролям Keycloak.
- **[redis-grafana](/ru/p/redis-grafana)** — ресендер телеметрии на Rust, контроллер каналов на FastAPI, Redis Stack TimeSeries и дашборды Grafana 11.4.

Для автономной разработки без подключения к живому ускорителю собран локальный Docker-стек с детерминированными симуляторами архива ВЭПП-2000 и TCP-потока. Продовая поставка оформлена как самодостаточный комплект Docker Compose с Nginx TLS 1.2/1.3, скриптами внутреннего CA и CI для фронтенда, Python и Rust.

## Стек и почему

- **Монорепозиторий pnpm + `@binp/ui` + `@binp/auth`.** Единая дизайн-система, один OIDC-клиент и общая проверка типов и сборки для всех четырёх приложений.
- **FastAPI + Rust.** Типизированные Python API для конфигураций и управления; Rust с Tokio для постоянного демона приёма TCP-телеметрии.
- **Docker Compose + Nginx TLS 1.2/1.3.** Повторяемое локальное моделирование и аккуратный продовый деплой.

## Статус

Внутренняя рабочая платформа ИЯФ СО РАН. Репозиторий закрыт, поэтому публичных ссылок нет.
