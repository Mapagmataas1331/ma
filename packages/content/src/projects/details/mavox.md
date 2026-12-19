---
features:
  - Rust workspace split cleanly into mavox-core (pure deterministic logic with no I/O or GPU), mavox-protocol, mavox-server, and mavox-client
  - wgpu/Vulkan renderer with a bitmask greedy mesher, multi-ring LOD, far heightmap, Hi-Z occlusion, dynamic sky, and shadow mapping
  - Authoritative server over QUIC (quinn + tokio) embedded for singleplayer or run standalone for LAN and multiplayer, with LZ4-compressed postcard chunk diff batches
  - Half-scale voxel blocks in 32×32×32 paletted chunks, supporting both flat worlds and spherical planet topology
  - Data-driven game-mode packages (package.toml + block registries + WASM scripts), shipping with the built-in Mavox Survival package
  - Over 700 automated workspace tests (unit, property-based with proptest, and Criterion benchmarks) with Windows, Linux x86-64, and Linux ARM64 CI
featuresRu:
  - Рабочее пространство Rust, разделённое на mavox-core (чистая детерминированная логика без I/O и GPU), mavox-protocol, mavox-server и mavox-client
  - Рендерер на wgpu/Vulkan с битовым greedy-мешером, кольцами LOD, дальней картой высот, Hi-Z отсечением, динамическим небом и тенями
  - Авторитетный сервер поверх QUIC (quinn + tokio), встроенный в одиночный режим или запускаемый отдельно для мультиплеера, с LZ4-сжатыми пакетами изменений чанков в формате postcard
  - Блоки половинного масштаба в палитровых чанках 32×32×32 с поддержкой как плоских миров, так и сферической топологии планеты
  - Игровые пакеты с данными и логикой (package.toml, реестры блоков и WASM-скрипты), включая встроенный пакет Mavox Survival
  - Более 700 автоматических тестов (юнит-тесты, property-тесты на proptest и бенчмарки Criterion) и CI под Windows, Linux x86-64 и Linux ARM64
stack:
  - Rust
  - wgpu (Vulkan)
  - winit
  - tokio
  - quinn (QUIC)
  - postcard
  - lz4_flex
  - glam
  - WASM
---

Mavox is a voxel sandbox engine written from scratch in Rust. Blocks are half a Minecraft block per axis, stored in 32×32×32 bit-packed paletted chunks, and worlds can run either as a traditional flat sheet or as a spherical planet whose surface normal drives gravity, camera orientation, and horizon fog.

The architecture separates pure simulation from I/O and rendering. `mavox-core` owns coordinates, block registries, deterministic world generation, edit diffs, collision, movement, and client prediction without touching async runtimes or GPU APIs. `mavox-server` runs the authoritative fixed-tick simulation over an abstract `Transport` trait (in-memory for singleplayer, QUIC via `quinn` for multiplayer), while `mavox-client` handles windowing (`winit`), rendering (`wgpu`/Vulkan), meshing workers, and local chunk caching.

## Rendering and performance

Meshing runs off the render thread using a bitmask mesher with greedy face merging. Distant terrain transitions through LOD rings into a far heightmap shell, paired with Hi-Z occlusion culling, dynamic time-of-day sky lighting (dawn, noon, dusk, midnight, stars, and moon phases), caves, and shadow mapping.

## Engine packages and testing

Each server loads a game-mode package (`package.toml`, block definitions, and WASM scripts); the default Mavox Survival package is also compiled in as a built-in fallback. The workspace includes over 700 automated tests—combining unit tests, `proptest` invariants, and `criterion` benchmarks—verified in CI across Windows, Linux x86-64, and Linux ARM64.

<!-- ru -->

Mavox — воксельный движок-песочница, написанный с нуля на Rust. Блоки имеют половинный размер относительно Minecraft по каждой оси и хранятся в битово-упакованных палитровых чанках 32×32×32. Мир может быть как плоским, так и сферическим — со сферической гравитацией, ориентацией камеры по нормали к поверхности и туманом на горизонте.

Архитектура строго отделяет симуляцию от сети и рендера. `mavox-core` отвечает за координаты, реестр блоков, детерминированную генерацию мира, диффы изменений, коллизии, физику движения и предсказание на клиенте — без асинхронного ввода-вывода и GPU-зависимостей. `mavox-server` запускает авторитетную симуляцию с фиксированным тиком поверх трейта `Transport` (в памяти для одиночной игры или по QUIC через `quinn` для сети), а `mavox-client` отвечает за окно (`winit`), рендер (`wgpu`/Vulkan), фоновых воркеров мешинга и кэш чанков.

## Рендеринг и производительность

Построение мешей вынесено из потока рендера и использует битовый greedy-мешер. Дальний ландшафт переходит через кольца LOD в дальнюю карту высот; вместе с этим работают Hi-Z отсечение невидимой геометрии, динамическое небо и освещение по времени суток (рассвет, полдень, закат, ночь, звёзды и фазы луны), пещеры и тени.

## Игровые пакеты и тестирование

Каждый сервер загружает пакет игрового режима (`package.toml`, описания блоков и WASM-скрипты); базовый пакет Mavox Survival встроен в движок по умолчанию. В репозитории более 700 автоматических тестов (юнит-тесты, property-тесты `proptest` и бенчмарки `criterion`), которые прогоняются в CI на Windows, Linux x86-64 и Linux ARM64.
