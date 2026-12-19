import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { appViteDefaults, gitLastModified, hreflangAlternates, i18nPreloadPlugin, notFoundPlugin, ogImage, person, seoPagesPlugin } from '@ma/config/vite'
import { defineConfig } from 'vite'

const defaults = appViteDefaults(5173)
const origin = 'https://ma.cyou'
const alternates = hreflangAlternates(origin, '/', '/ru/')
const lastmod = gitLastModified(['apps/home/src', 'apps/home/index.html']) ?? '2026-12-19'

const descriptionEn =
  'Timofey Anashin (Mapagmataas) — software & systems developer. Résumé, projects including Mapulse, PocketCam, and Mavox (Vulkan voxel engine), plus an invite-only end-to-end encrypted chat.'
const descriptionRu =
  'Тимофей Анашин (Mapagmataas) — разработчик программного обеспечения и систем. Резюме, проекты Mapulse, PocketCam и Mavox (воксельный движок на Vulkan) и приватный зашифрованный чат.'

export default defineConfig({
  ...defaults,
  build: {
    ...defaults.build,
    rollupOptions: {
      output: {
        // React changes far less often than app code; a separate long-cached chunk survives app deploys.
        manualChunks: (id) => (/[\\/]node_modules[\\/](react|react-dom|scheduler)[\\/]/.test(id) ? 'react' : undefined),
      },
    },
  },
  plugins: [
    react(),
    tailwindcss(),
    i18nPreloadPlugin(),
    notFoundPlugin(['/dev/gallery', '/ru', '/ru/']),
    // writes dist/index.html, dist/ru/index.html, dist/dev/gallery.html (noindex) and sitemap.xml
    seoPagesPlugin(origin, [
      {
        path: '/',
        lang: 'en',
        title: 'Timofey Anashin (Mapagmataas) · ma.cyou',
        description: descriptionEn,
        ogTitle: 'Timofey Anashin (Mapagmataas) · ma.cyou',
        ogDescription: 'Software & systems developer. Résumé (me.ma.cyou), projects — Mapulse, PocketCam, Mavox — and an invite-only E2E encrypted chat.',
        image: ogImage('home'),
        imageAlt: 'ma.cyou: Timofey Anashin (Mapagmataas) — résumé, projects (Mapulse, PocketCam, Mavox), and an invite-only encrypted chat.',
        alternates,
        lastmod,
        jsonLd: [
          {
            '@context': 'https://schema.org',
            '@type': 'WebSite',
            '@id': 'https://ma.cyou/#website',
            name: 'ma.cyou',
            url: 'https://ma.cyou/',
            description: descriptionEn,
            inLanguage: ['en', 'ru'],
            author: { '@id': person['@id'] },
          },
          { '@context': 'https://schema.org', ...person },
        ],
      },
      {
        path: '/ru/',
        lang: 'ru',
        title: 'Тимофей Анашин (Mapagmataas) · ma.cyou',
        description: descriptionRu,
        ogTitle: 'Тимофей Анашин (Mapagmataas) · ma.cyou',
        ogDescription: 'Разработчик ПО и систем. Резюме (me.ma.cyou), проекты Mapulse, PocketCam, Mavox и приватный чат со сквозным шифрованием.',
        keywords: 'Тимофей Анашин, Mapagmataas, ma.cyou, Mapulse, PocketCam, Mavox, воксельный движок, Vulkan, Rust, ИЯФ СО РАН, ESP32, Linux, PostgreSQL, Redis, Grafana, разработчик',
        image: ogImage('home'),
        imageAlt: 'ma.cyou: Тимофей Анашин (Mapagmataas) — резюме, проекты (Mapulse, PocketCam, Mavox) и приватный зашифрованный чат.',
        alternates,
        lastmod,
        noscript:
          '<main><h1>Тимофей Анашин (Mapagmataas) — ma.cyou</h1><p>Разработчик ПО и систем из Новосибирска: системы работы с данными в ИЯФ СО РАН, воксельный движок Mavox на Rust и Vulkan, Mapulse, PocketCam и встроенные решения на ESP32.</p><nav aria-label="Сайты ma.cyou"><ul><li><a href="https://me.ma.cyou/ru/">Резюме (me.ma.cyou)</a></li><li><a href="https://projects.ma.cyou/ru/">Проекты (projects.ma.cyou)</a></li><li><a href="https://pulse.ma.cyou/ru/">Mapulse — монитор железа (pulse.ma.cyou)</a></li><li><a href="https://pocketcam.ma.cyou/ru/">PocketCam — веб-камера с телефона (pocketcam.ma.cyou)</a></li><li><a href="https://chat.ma.cyou/ru/">Чат (chat.ma.cyou)</a></li><li><a href="https://ma.cyou/">English version (ma.cyou)</a></li></ul></nav></main>',
        jsonLd: [
          {
            '@context': 'https://schema.org',
            '@type': 'WebSite',
            '@id': 'https://ma.cyou/ru/#website',
            name: 'ma.cyou',
            url: 'https://ma.cyou/ru/',
            description: descriptionRu,
            inLanguage: 'ru',
            author: { '@id': person['@id'] },
          },
          { '@context': 'https://schema.org', ...person },
        ],
      },
      { path: '/dev/gallery', title: 'Component gallery · ma.cyou', description: 'Internal UI component gallery.', noindex: true },
    ]),
  ],
})
