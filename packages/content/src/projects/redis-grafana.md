---
slug: redis-grafana
title: redis-grafana
titleRu: redis-grafana
tags:
  - Rust
  - Redis
  - Grafana
  - FastAPI
  - React
year: 2026
status: active
category: work
context: work
featured: true
summary: High-throughput Rust TCP-to-RedisTimeSeries telemetry resender (~9× less RAM, ~20–32× less CPU), FastAPI controller with Keycloak RBAC, and Grafana 11.4 dashboards.
summaryRu: Ресендер телеметрии на Rust для RedisTimeSeries (~9× меньше RAM, ~20–32× меньше CPU), контроллер на FastAPI с Keycloak RBAC и дашборды Grafana 11.4.
links: []
images:
  - src: /shots/redis-grafana/dashboard.webp
    width: 1600
    height: 900
    alt: Grafana 11.4 dashboard showing live simulated RedisTimeSeries telemetry curves
    altRu: Дашборд Grafana 11.4 с живыми рядами телеметрии из RedisTimeSeries
    caption: Live telemetry curves in Grafana 11.4
    captionRu: Живые ряды телеметрии в Grafana 11.4
    source: screenshot from local simulated stack
  - src: /shots/redis-grafana/controller.webp
    width: 1600
    height: 900
    alt: BINP Telemetry Controller managing 430 RedisTimeSeries channels and retention periods
    altRu: Контроллер телеметрии ИЯФ для 430 каналов RedisTimeSeries
    caption: Channel retention and forwarding controller (430 channels)
    captionRu: Контроллер хранения и пересылки 430 каналов
    source: screenshot from local simulated stack
---
