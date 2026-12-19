---
features:
  - Unified web browser and editor across BINP PostgreSQL configuration databases (vepp2k_corrections, vepp2k_pulse, vacuum_conf)
  - Migrated backend to FastAPI (services/configs-api) with typed validation and zero direct DB exposure
  - Open read-only browsing on the local network, with Keycloak OIDC and JWT role checks required for editing
  - Guarded edit mode backed by server-side sessions and rollback of recent changes within a session
  - Multi-column sorting, table filtering, pagination, and foreign-key navigation between related tables
  - Integrated into the BINP Control Workspace with shared @binp/ui themes and RU/EN localization
featuresRu:
  - Единый веб-интерфейс для конфигурационных баз PostgreSQL ИЯФ (vepp2k_corrections, vepp2k_pulse, vacuum_conf)
  - Бэкенд переведён на FastAPI (services/configs-api) с типизированной валидацией без прямого доступа к БД
  - Открытый режим чтения в локальной сети; редактирование защищено Keycloak OIDC и проверкой ролей JWT
  - Защищённый режим правок с серверными сессиями и откатом последних изменений в рамках сессии
  - Сортировка по нескольким столбцам, фильтр таблиц, пагинация и переходы по внешним ключам
  - Входит в BINP Control Workspace с общими темами @binp/ui и локализацией RU/EN
stack:
  - PostgreSQL
  - FastAPI
  - Python
  - React
  - TypeScript
  - Keycloak (OIDC)
  - JWT
  - Nginx
  - Docker Compose
---

## The problem

Accelerator configuration lives across several PostgreSQL databases (`vepp2k_corrections`, `vepp2k_pulse`, `vacuum_conf`). Engineers need fast read-only lookup on the LAN and safe, auditable edits without desktop SQL clients or the risk of an unguarded `UPDATE`.

## How it works

Now part of the unified [BINP Control Workspace](/p/binp-platform), db-configs pairs a React + TypeScript frontend (`@binp/ui`) with a FastAPI service (`services/configs-api`). Anyone on the LAN can inspect databases, filter tables, sort columns, and follow foreign-key links without signing in. Editing requires signing in through Keycloak OIDC with the appropriate JWT role and runs inside a guarded server-side session so recent changes can be rolled back cleanly.

## Stack and why

- **FastAPI + `shared-auth`.** Typed Python API with shared Keycloak JWT verification between the browser and PostgreSQL.
- **React + TypeScript + `@binp/ui`.** Fast table browsing, foreign-key chips, and an explicit read-only vs. edit boundary.
- **Nginx + Docker Compose.** Deployed alongside the rest of the BINP workspace with TLS termination and environment-only secrets.

## Status

Internal work tool at BINP. The source is private, so there are no public links.

<!-- ru -->

## Задача

Конфигурация ускорительного комплекса хранится в нескольких базах PostgreSQL (`vepp2k_corrections`, `vepp2k_pulse`, `vacuum_conf`). Инженерам нужен быстрый просмотр в локальной сети и безопасные правки без десктопных SQL-клиентов и риска случайного `UPDATE`.

## Как это работает

В составе единой платформы [BINP Control Workspace](/ru/p/binp-platform) приложение db-configs объединяет фронтенд на React + TypeScript (`@binp/ui`) и сервис на FastAPI (`services/configs-api`). Просмотр таблиц, сортировка, поиск и переходы по внешним ключам открыты в локальной сети без входа. Для правок требуется вход через Keycloak OIDC с нужной ролью в JWT; изменения идут внутри серверной сессии с возможностью отката.

## Стек и почему

- **FastAPI + `shared-auth`.** Типизированный API на Python с общей проверкой Keycloak JWT между браузером и PostgreSQL.
- **React + TypeScript + `@binp/ui`.** Быстрый просмотр таблиц, ссылки по внешним ключам и явное разделение чтения и редактирования.
- **Nginx + Docker Compose.** Развёртывание в составе общей платформы ИЯФ с TLS и секретами только в окружении.

## Статус

Внутренний рабочий инструмент ИЯФ СО РАН. Исходники закрыты, поэтому публичных ссылок нет.
