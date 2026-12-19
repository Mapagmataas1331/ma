---
features:
  - Rewritten from Plotly to tree-shaken ECharts, cutting first-load JS+CSS transfer by 79% (~1,727 KB raw to ~358 KB gzipped)
  - Smooth rendering even on low-end tablets via capped devicePixelRatio, progressive rendering, and adaptive downsampling
  - Six analysis plot modes on top of standard views: Area, Step, Moving Average, Derivative (dY/dt), Normalized %, and FFT Spectrum
  - Compact Full-HD viewport-locked workspace with both channel tree and flat all-channels search across 3,300+ channels
  - Shareable URL state, explicit timezone-aware ranges, multi-axis scaling, and CSV/TSV export
  - Part of the unified BINP Control Workspace with shared RU/EN localization and light/dark themes
featuresRu:
  - Переписан с Plotly на tree-shaken ECharts: объём JS+CSS при первой загрузке снизился на 79% (~1 727 КБ → ~358 КБ gzip)
  - Плавная работа даже на слабых планшетах за счёт ограничения devicePixelRatio, прогрессивного рендера и адаптивного прореживания
  - Шесть режимов анализа поверх базовых графиков: Area, Step, скользящее среднее, производная (dY/dt), нормализация (%) и спектр FFT
  - Компактная рабочая область под Full HD с деревом каналов и сквозным поиском по более чем 3 300 каналам
  - Обмен состоянием через URL, явная работа с часовыми поясами, многоосевой режим и экспорт в CSV/TSV
  - Часть единой платформы BINP Control Workspace с общей локализацией RU/EN и светлой/тёмной темами
stack:
  - React
  - TypeScript
  - Vite
  - Tailwind
  - ECharts
  - PostgreSQL
  - Nginx
---

## The problem

Operators and physicists need to inspect dense historical accelerator channels side by side without waiting on heavy bundles or struggling on control-room tablets. The earlier Plotly frontend shipped over 1.7 MB of raw assets on first load and lacked built-in signal analysis modes.

## How it works

As part of the unified [BINP Control Workspace](/p/binp-platform), db-plots was rewritten onto tree-shaken **ECharts**. First-load JS+CSS wire transfer dropped by **79%** (~1,727 KB raw down to ~358 KB gzipped, and ~0.8 KB on cached repeat loads), while capped `devicePixelRatio`, progressive rendering, and adaptive downsampling keep panning and zooming smooth on modest tablets.

Users search across 3,300+ channels by hierarchy tree or flat list, pick explicit timezone-aware ranges, switch between single/multi Y axes and linear/log scales, share exact views via URL state, export to CSV/TSV, and inspect curves with six analysis modes: **Area**, **Step**, **Moving Average**, **Derivative (`dY/dt`)**, **Normalized %**, and **FFT Spectrum**.

## Stack and why

- **Tree-shaken ECharts.** Dramatically smaller bundle and faster canvas rendering on dense series than Plotly.
- **React + TypeScript + Vite + `@binp/ui`.** Compact viewport-locked Full-HD layout with shared themes and RU/EN localization.
- **PostgreSQL / archive API.** Explicit timezone conversion and server-side compression levels for long ranges.

## Status

Internal work tool at BINP. The source is private, so there are no public links.

<!-- ru -->

## Задача

Операторам и физикам нужно быстро сравнивать плотные архивные каналы ускорителя рядом, не ожидая тяжёлых бандлов и без тормозов на планшетах в пультовой. Прежняя версия на Plotly отдавала более 1,7 МБ при первой загрузке и не имела встроенных режимов анализа сигнала.

## Как это работает

В рамках единой платформы [BINP Control Workspace](/ru/p/binp-platform) приложение db-plots переписано на tree-shaken **ECharts**. Передача JS+CSS при первой загрузке сократилась на **79%** (~1 727 КБ → ~358 КБ gzip, около 0,8 КБ при повторных открытиях), а ограничение `devicePixelRatio`, прогрессивный рендер и адаптивное прореживание сохраняют плавность даже на недорогих планшетах.

Пользователь ищет нужные каналы среди 3 300+ записей по дереву или общему списку, задаёт интервал с явным учётом часового пояса, переключает оси и масштаб, делится состоянием через URL, выгружает CSV/TSV и анализирует кривые в шести режимах: **Area**, **Step**, **скользящее среднее**, **производная (`dY/dt`)**, **нормализация (%)** и **спектр FFT**.

## Стек и почему

- **Tree-shaken ECharts.** Намного меньший бандл и быстрый canvas-рендер плотных рядов по сравнению с Plotly.
- **React + TypeScript + Vite + `@binp/ui`.** Компактный интерфейс под Full HD с общими темами и локализацией RU/EN.
- **PostgreSQL / архивный API.** Явная работа с часовыми поясами и уровнями прореживания на длинных интервалах.

## Статус

Внутренний рабочий инструмент ИЯФ СО РАН. Исходники закрыты, поэтому публичных ссылок нет.
