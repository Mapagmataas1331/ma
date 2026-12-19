import { readFileSync } from 'node:fs'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { appViteDefaults, gitLastModified, hreflangAlternates, i18nPreloadPlugin, notFoundPlugin, ogImage, person, seoPagesPlugin } from '@ma/config/vite'
import { defineConfig } from 'vite'

interface ResumeJson {
  experience: { org: string; kind?: string }[]
  education: { org: string }[]
  skills: Record<string, string[]>
}

// Facts for the JSON-LD come from the résumé itself, so they cannot drift from the page.
const resumeEn = JSON.parse(readFileSync(new URL('../../packages/content/src/resume.en.json', import.meta.url), 'utf8')) as ResumeJson
const resumeRu = JSON.parse(readFileSync(new URL('../../packages/content/src/resume.ru.json', import.meta.url), 'utf8')) as ResumeJson

const origin = 'https://me.ma.cyou'
const alternates = hreflangAlternates(origin, '/', '/ru/')
const lastmod = gitLastModified(['packages/content/src/resume.en.json', 'packages/content/src/resume.ru.json', 'apps/resume/src']) ?? '2026-12-19'

const descriptionEn = 'Résumé of Timofey (Mapagmataas): web systems, PostgreSQL and Redis, Linux infrastructure. About three years at the Budker Institute of Nuclear Physics.'
const descriptionRu = 'Резюме Тимофея Анашина (Mapagmataas): веб-системы, PostgreSQL и Redis, инфраструктура Linux, Rust и Vulkan. Около трёх лет в ИЯФ СО РАН.'

export default defineConfig({
  ...appViteDefaults(5174),
  plugins: [
    react(),
    tailwindcss(),
    i18nPreloadPlugin(),
    notFoundPlugin(['/ru', '/ru/']),
    seoPagesPlugin(origin, [
      {
        path: '/',
        lang: 'en',
        title: 'Timofey — Résumé: web systems, PostgreSQL, Linux · me.ma.cyou',
        description: descriptionEn,
        ogTitle: 'Timofey — Résumé',
        ogDescription: 'CV without the corporate fog — web systems, PostgreSQL, Linux.',
        type: 'profile',
        keywords: 'Timofey Anashin, Mapagmataas, résumé, CV, software developer, BINP, PostgreSQL, Redis, Linux, Grafana, Rust, Novosibirsk',
        image: ogImage('resume'),
        alternates,
        lastmod,
        jsonLd: [
          {
            '@context': 'https://schema.org',
            '@type': 'ProfilePage',
            url: 'https://me.ma.cyou/',
            name: 'Timofey — Résumé',
            inLanguage: ['en', 'ru'],
            mainEntity: {
              ...person,
              // freelance clients are not employers
              worksFor: resumeEn.experience.filter((job) => job.kind !== 'freelance').map((job) => ({ '@type': 'Organization', name: job.org })),
              alumniOf: resumeEn.education.map((school) => ({ '@type': 'EducationalOrganization', name: school.org })),
              knowsAbout: [...new Set(Object.values(resumeEn.skills).flat())],
            },
          },
        ],
      },
      {
        path: '/ru/',
        lang: 'ru',
        title: 'Тимофей Анашин — Резюме: веб-системы, PostgreSQL, Linux · me.ma.cyou',
        description: descriptionRu,
        ogTitle: 'Тимофей Анашин — Резюме',
        ogDescription: 'Резюме без корпоративного тумана — веб-системы, PostgreSQL, Linux, Rust.',
        type: 'profile',
        keywords: 'Тимофей Анашин, Mapagmataas, резюме, разработчик, ИЯФ СО РАН, PostgreSQL, Redis, Linux, Grafana, Rust, Новосибирск',
        image: ogImage('resume'),
        alternates,
        lastmod,
        noscript:
          '<main><h1>Тимофей Анашин (Mapagmataas) — Резюме</h1><p>Разработчик веб-систем и инфраструктуры Linux из Новосибирска. Около трёх лет в ИЯФ СО РАН: веб-сервисы для данных ускорительного комплекса, PostgreSQL, Redis, Grafana, systemd, Keycloak, а также проекты на Rust и Vulkan.</p><nav aria-label="Ссылки"><ul><li><a href="https://ma.cyou/ru/">Главная (ma.cyou)</a></li><li><a href="https://projects.ma.cyou/ru/">Проекты (projects.ma.cyou)</a></li><li><a href="https://me.ma.cyou/">English résumé (me.ma.cyou)</a></li><li><a href="mailto:me@ma.cyou">me@ma.cyou</a></li></ul></nav></main>',
        jsonLd: [
          {
            '@context': 'https://schema.org',
            '@type': 'ProfilePage',
            url: 'https://me.ma.cyou/ru/',
            name: 'Тимофей Анашин — Резюме',
            inLanguage: 'ru',
            mainEntity: {
              ...person,
              worksFor: resumeRu.experience.filter((job) => job.kind !== 'freelance').map((job) => ({ '@type': 'Organization', name: job.org })),
              alumniOf: resumeRu.education.map((school) => ({ '@type': 'EducationalOrganization', name: school.org })),
              knowsAbout: [...new Set(Object.values(resumeRu.skills).flat())],
            },
          },
        ],
      },
    ]),
  ],
})
