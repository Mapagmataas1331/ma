---
features:
  - Temperatures, fan speeds (icons spin at the real rpm), CPU, GPU, RAM, network, disk usage and UPS monitoring
  - Movable and resizable tiles, with seven one-click presets including Overclocker and an OLED saver
  - Transparent or borderless window; always on top, pinned to the desktop, or click-through
  - Lives in the tray and does no work while hidden; about 0.4% of one CPU thread and about 9 MB of RAM while visible, about 4.5 MB in the tray
  - Windows counters and NVIDIA NVML need no setup; CPU, board and fans need a one-time driver prompt
  - Read-only: it never changes fan curves or sends a UPS shutdown
featuresRu:
  - Температуры, обороты вентиляторов (иконки крутятся с реальной скоростью), CPU, GPU, ОЗУ, сеть, диски и мониторинг ИБП
  - Плитки можно двигать и менять в размере; семь пресетов, в том числе Overclocker и режим для OLED
  - Прозрачное или безрамочное окно: поверх всех окон, на рабочем столе или сквозь клики
  - Живёт в трее и ничего не делает, пока скрыто; около 0,4% одного потока CPU и около 9 МБ ОЗУ, когда окно видно, около 4,5 МБ в трее
  - Счётчики Windows и NVIDIA NVML работают без настройки; для CPU, платы и вентиляторов нужен одноразовый запрос прав на драйвер
  - Только чтение: кривые вентиляторов не меняются, команда выключения ИБП не отправляется
stack:
  - Rust
  - egui
  - winit
  - GDI CPU rasterizer
  - Win32
  - PDH
  - NVML
  - LibreHardwareMonitorLib
  - Native AOT
  - USB HID
  - NUT
---

## The problem

Hardware monitors on Windows are often heavy: a full widget engine, a GPU context, and work that keeps going after you hide the window. Mapulse is a lighter alternative to Wallpaper Engine's system info: a small native app that shows what your PC is doing and goes to sleep when you close it to the tray.

## How it works

Open Mapulse, pick one of the seven presets, and arrange the tiles. It shows temperatures, fan speeds (the icons spin at the real rpm, slowed 30× so you can see them), CPU, GPU and RAM usage, network and disks, and UPS status. Tiles move, resize, add and remove; the layout scales with the window. The window can be transparent or borderless, always on top, pinned to the desktop, or click-through. Close it to the tray and the sensor thread sleeps: no polling, no drawing. Ctrl+Alt+M brings it back.

Sensors come from the cheapest source that is available. Windows counters (load, memory, disks, network) and NVIDIA NVML need nothing extra. CPU, motherboard and fan sensors need a one-time setup: a signed PawnIO driver and a small Mapulse Sensor Service, which starts on demand and stops shortly after Mapulse closes. If HWiNFO is running with shared memory on, Mapulse reads from it instead. UPS units (Megatec/Voltronic over USB, or others through NUT) are read-only, apart from a confirmed beeper toggle and a short battery test; shutdown is never sent.

Measured on the developer's PC (Core i7-9700KF, Windows 11) with the default Dashboard layout and a 1 second refresh, it uses about 0.4% of one CPU thread and about 9 MB of RAM (working set) while visible, and about 4.5 MB and no CPU while hidden in the tray.

## Stack and why

- **Rust with egui and winit.** A native Windows window and a tray icon, with no runtime to install.
- **A small CPU rasterizer into a GDI DIB.** It redraws only the pixels that changed, and never opens a GPU context.
- **Win32, PDH and NVML.** Tray, window behaviour, Windows performance counters and NVIDIA GPU data.
- **LibreHardwareMonitorLib in a Native AOT helper.** Driver sensors without asking users to install .NET.
- **USB HID and NUT.** Direct Megatec/Voltronic UPS readings, and a read-only client for other brands.

## Status

Version 0.9.0 for Windows 10 and 11 (64-bit). There is no installer and no runtime to add: unpack the official build and run it. The source is readable on GitHub, but the licence isn't open source: you may use the official build, not redistribute or sell it.

<!-- ru -->

## Задача

Мониторы железа для Windows часто оказываются тяжёлыми: целый движок виджетов, GPU-контекст и работа, которая не останавливается, когда окно уже скрыто. Mapulse — более лёгкая альтернатива системной информации Wallpaper Engine: небольшое нативное приложение, которое показывает, что делает компьютер, и засыпает, когда его закрывают в трей.

## Как это работает

Откройте Mapulse, выберите один из семи пресетов и расставьте плитки. На экране — температуры, обороты вентиляторов (иконки крутятся с реальной скоростью, замедленной в 30 раз, чтобы это было видно), нагрузка CPU, GPU и ОЗУ, сеть и диски, а также состояние ИБП. Плитки можно двигать, менять в размере, добавлять и удалять; вёрстка масштабируется вместе с окном. Окно может быть прозрачным или без рамки, поверх всех окон, на рабочем столе или сквозь клики. Закройте его в трей — поток опроса датчиков засыпает: нет ни опроса, ни отрисовки. Вернуть окно можно сочетанием Ctrl+Alt+M.

Датчики берутся из самого дешёвого доступного источника. Счётчики Windows (нагрузка, память, диски, сеть) и NVIDIA NVML не требуют ничего дополнительного. Для датчиков CPU, материнской платы и вентиляторов нужна одноразовая настройка: подписанный драйвер PawnIO и небольшой сервис Mapulse Sensor Service, который запускается по требованию и останавливается вскоре после закрытия Mapulse. Если запущен HWiNFO с общей памятью, Mapulse читает данные оттуда. ИБП (Megatec/Voltronic по USB или другие через NUT) доступны только для чтения, кроме подтверждённого включения и выключения пищалки и короткого теста батареи; команда выключения не отправляется никогда.

На компьютере разработчика (Core i7-9700KF, Windows 11) с пресетом Dashboard по умолчанию и обновлением раз в секунду программа занимает около 0,4% одного потока CPU и около 9 МБ ОЗУ (рабочий набор), когда окно видно, и около 4,5 МБ без нагрузки на CPU, когда скрыта в трее.

## Стек и почему

- **Rust, egui и winit.** Нативное окно Windows и иконка в трее, без среды выполнения, которую нужно ставить отдельно.
- **Небольшой CPU-растеризатор в GDI DIB.** Перерисовываются только изменившиеся пиксели, GPU-контекст не открывается.
- **Win32, PDH и NVML.** Трей, поведение окна, счётчики производительности Windows и данные NVIDIA GPU.
- **LibreHardwareMonitorLib в Native AOT-помощнике.** Датчики через драйвер без установки .NET у пользователя.
- **USB HID и NUT.** Прямое чтение ИБП Megatec/Voltronic и клиент только для чтения для других производителей.

## Статус

Версия 0.9.0 для Windows 10 и 11 (64-разрядная). Установщика нет, дополнительную среду выполнения ставить не нужно: распакуйте официальную сборку и запустите её. Исходники открыты для чтения на GitHub, но лицензия не открытая: официальную сборку можно использовать, но нельзя распространять или продавать.
