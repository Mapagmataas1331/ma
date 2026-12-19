import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { appViteDefaults, cspApiOriginPlugin, hreflangAlternates, i18nPreloadPlugin, notFoundPlugin, ogImage, renderHead } from '@ma/config/vite'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

/** Emits dist/ru/index.html after VitePWA finishes so the PWA precache keeps the untouched root index.html. */
function chatRuPagePlugin(): Plugin {
  let outDir = ''
  const origin = 'https://chat.ma.cyou'
  const alternates = hreflangAlternates(origin, '/', '/ru/')
  return {
    name: 'ma-chat-ru-page',
    apply: 'build',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir)
    },
    closeBundle() {
      const index = join(outDir, 'index.html')
      if (!existsSync(index)) return
      const template = readFileSync(index, 'utf8')
      const ruHtml = renderHead(template, origin, {
        path: '/ru/',
        lang: 'ru',
        title: 'Чат — приватный мессенджер со сквозным шифрованием · chat.ma.cyou',
        description: 'Приватный мессенджер по приглашениям от Тимофея Анашина (Mapagmataas) для личных и небольших групповых чатов. Сообщения и файлы шифруются в браузере.',
        ogTitle: 'chat.ma.cyou — приватный зашифрованный чат',
        ogDescription: 'Мессенджер по приглашениям для личных и небольших групповых чатов. Сообщения и файлы шифруются в браузере перед отправкой.',
        keywords: 'chat.ma.cyou, сквозное шифрование, приватный мессенджер, E2EE, libsodium, Тимофей Анашин, Mapagmataas, ma.cyou',
        image: ogImage('chat'),
        imageAlt: 'chat.ma.cyou: приватный мессенджер со сквозным шифрованием для личных и небольших групповых чатов.',
        alternates,
        noscript:
          '<main><h1>chat.ma.cyou — приватный мессенджер со сквозным шифрованием</h1><p>Приватный веб-мессенджер Тимофея Анашина (Mapagmataas) для личных и небольших групповых чатов. Сообщения и файлы шифруются в браузере с помощью libsodium перед отправкой. Для клиентского шифрования требуется JavaScript.</p><nav aria-label="Сайты ma.cyou"><ul><li><a href="https://ma.cyou/ru/">Главная (ma.cyou/ru/)</a></li><li><a href="https://me.ma.cyou/ru/">Резюме (me.ma.cyou/ru/)</a></li><li><a href="https://projects.ma.cyou/ru/p/chat">О проекте Чат</a></li><li><a href="https://projects.ma.cyou/ru/">Проекты (projects.ma.cyou/ru/)</a></li><li><a href="https://chat.ma.cyou/">English version</a></li></ul></nav></main>',
        jsonLd: [
          {
            '@context': 'https://schema.org',
            '@type': 'WebApplication',
            name: 'chat.ma.cyou',
            url: 'https://chat.ma.cyou/ru/',
            description: 'Приватный мессенджер по приглашениям для личных и небольших групповых чатов. Сообщения и файлы шифруются в браузере перед отправкой.',
            applicationCategory: 'CommunicationApplication',
            operatingSystem: 'Any',
            browserRequirements: 'Требуется JavaScript и современный браузер.',
            inLanguage: 'ru',
            image: ogImage('chat'),
            sameAs: 'https://projects.ma.cyou/ru/p/chat',
            author: { '@type': 'Person', '@id': 'https://ma.cyou/#person', name: 'Timofey', alternateName: 'Mapagmataas', url: 'https://ma.cyou/' },
          },
        ],
      })
      mkdirSync(join(outDir, 'ru'), { recursive: true })
      writeFileSync(join(outDir, 'ru', 'index.html'), ruHtml)
    },
  }
}

export default defineConfig({
  ...appViteDefaults(5176),
  esbuild: { target: 'esnext' },
  optimizeDeps: {
    esbuildOptions: { target: 'esnext', supported: { 'top-level-await': true } },
  },
  build: {
    target: 'esnext',
    // libsodium-wrappers-sumo alone is ~1.5–2 MiB; keep the Vite warning threshold just above that.
    chunkSizeWarningLimit: 1800,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('libsodium')) return 'sodium'
          if (id.includes('node_modules/react-dom') || id.includes('node_modules/react/') || id.includes('node_modules/scheduler')) {
            return 'react'
          }
          if (id.includes('node_modules/dexie')) return 'dexie'
          if (id.includes('@tanstack/react-query')) return 'query'
          if (id.includes('node_modules/react-router') || id.includes('node_modules/react-i18next') || id.includes('node_modules/i18next')) {
            return 'router-i18n'
          }
          if (id.includes('node_modules/lucide-react')) return 'icons'
        },
      },
    },
  },
  plugins: [
    react(),
    tailwindcss(),
    notFoundPlugin(['/ru', '/ru/']),
    i18nPreloadPlugin(),
    cspApiOriginPlugin(),
    // sitemap.xml is a static file in public/. Head tags live in index.html so the PWA precache sees the final index.html;
    // chatRuPagePlugin emits dist/ru/index.html after VitePWA finishes.
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'script',
      manifest: {
        // Stable app identity: without it Android derives the id from start_url and re-installing
        // the app can look like a second, unrelated app.
        id: '/',
        name: 'Chat',
        short_name: 'Chat',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        // Chromium reads display_override and launch_handler; the fallback keeps older browsers
        // on `standalone` instead of a browser tab.
        display_override: ['standalone', 'minimal-ui'],
        launch_handler: { client_mode: ['standalone', 'minimal-ui'] },
        categories: ['productivity', 'social'],
        prefer_related_applications: false,
        background_color: '#12141c',
        theme_color: '#12141c',
        icons: [
          { src: '/web-app-manifest-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/web-app-manifest-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          // Android crops maskable icons to a circle/ squircle of its own choosing, so the artwork
          // has to sit inside the safe zone — this copy is inset to 76%.
          { src: '/web-app-manifest-maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Take control immediately so iOS can subscribe to push on first launch (Discourse hit).
        skipWaiting: true,
        clientsClaim: true,
        // Safety margin so the sodium chunk stays precached for offline use.
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        navigateFallbackDenylist: [/^\//],
        runtimeCaching: [],
        importScripts: ['sw-push.js'],
      },
    }),
    chatRuPagePlugin(),
  ],
})
