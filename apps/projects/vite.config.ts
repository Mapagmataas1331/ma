import { readdirSync, readFileSync } from 'node:fs'
import { appViteDefaults, breadcrumbs, clip, gitLastModified, hreflangAlternates, i18nPreloadPlugin, notFoundPlugin, ogImage, person, seoPagesPlugin, type SeoPage } from '@ma/config/vite'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { parseFrontMatter } from '../../packages/content/src/frontmatter'
import { LIST_DESCRIPTION, LIST_DESCRIPTION_RU, LIST_TITLE, LIST_TITLE_RU, ORIGIN, projectTitle } from './src/head'

const origin = ORIGIN
const contentDir = new URL('../../packages/content/src/projects/', import.meta.url)

interface ProjectMeta {
  slug: string
  title: string
  titleRu?: string
  summary: string
  summaryRu?: string
  year: number
  tags?: string[]
  links?: { label?: string; labelRu?: string; href: string; kind: string }[]
  images?: { src: string; alt: string; altRu?: string }[]
}

const esc = (v: string) => v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

// Same frontmatter the app bundles (packages/content), read at build time for the static head tags.
const projects = readdirSync(contentDir)
  .filter((file) => file.endsWith('.md'))
  .map((file) => parseFrontMatter(readFileSync(new URL(file, contentDir), 'utf8')).data as unknown as ProjectMeta)
  .sort((a, b) => b.year - a.year || a.title.localeCompare(b.title))

const listLastmod = gitLastModified(['packages/content/src/projects', 'apps/projects/src']) ?? '2026-12-19'
const listAlternates = hreflangAlternates(origin, '/', '/ru/')

function projectPages(project: ProjectMeta): SeoPage[] {
  const enPath = `/p/${project.slug}`
  const ruPath = `/ru/p/${project.slug}`
  const enUrl = origin + enPath
  const ruUrl = origin + ruPath
  const alternates = hreflangAlternates(origin, enPath, ruPath)
  const repo = project.links?.find((link) => link.kind === 'github')?.href
  const live = project.links?.find((link) => link.kind === 'live')?.href
  const cover = project.images?.[0]
  const lastmod = gitLastModified([`packages/content/src/projects/${project.slug}.md`, `packages/content/src/projects/details/${project.slug}.md`]) ?? '2026-12-19'
  const titleRu = project.titleRu || project.title
  const summaryRu = project.summaryRu || project.summary

  const enPage: SeoPage = {
    path: enPath,
    lang: 'en',
    title: projectTitle(project.title),
    description: clip(project.summary, 160),
    ogTitle: project.title,
    type: 'article',
    alternates,
    keywords: [project.title, ...(project.tags ?? []), 'Timofey Anashin', 'Mapagmataas', 'ma.cyou'].join(', '),
    noscript: `<main><h1>${esc(project.title)}</h1><p>${esc(project.summary)}</p>${project.tags?.length ? `<p>Tags: ${esc(project.tags.join(', '))}</p>` : ''}<nav aria-label="Project links"><ul>${(project.links ?? []).map((l) => `<li><a href="${esc(l.href)}">${esc(l.label ?? l.kind)}</a></li>`).join('')}<li><a href="/">All projects (projects.ma.cyou)</a></li><li><a href="${ruPath}">Русская версия</a></li><li><a href="https://ma.cyou/">Home (ma.cyou)</a></li></ul></nav></main>`,
    image: ogImage('projects', project.title, project.summary),
    imageAlt: `${project.title}: ${clip(project.summary, 120)}`,
    lastmod,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': repo ? 'SoftwareSourceCode' : 'CreativeWork',
        '@id': `${enUrl}#project`,
        name: project.title,
        description: project.summary,
        url: enUrl,
        inLanguage: 'en',
        ...(repo ? { codeRepository: repo } : {}),
        ...(live ? { sameAs: live } : {}),
        ...(cover ? { image: origin + cover.src } : {}),
        keywords: project.tags?.join(', '),
        dateCreated: String(project.year),
        author: person,
      },
      breadcrumbs([
        { name: 'Projects', url: `${origin}/` },
        { name: project.title, url: enUrl },
      ]),
    ],
  }

  const ruPage: SeoPage = {
    path: ruPath,
    lang: 'ru',
    title: projectTitle(titleRu),
    description: clip(summaryRu, 160),
    ogTitle: titleRu,
    type: 'article',
    alternates,
    keywords: [titleRu, project.title, ...(project.tags ?? []), 'Тимофей Анашин', 'Mapagmataas', 'ma.cyou'].join(', '),
    noscript: `<main><h1>${esc(titleRu)}</h1><p>${esc(summaryRu)}</p>${project.tags?.length ? `<p>Теги: ${esc(project.tags.join(', '))}</p>` : ''}<nav aria-label="Ссылки проекта"><ul>${(project.links ?? []).map((l) => `<li><a href="${esc(l.href)}">${esc(l.labelRu ?? l.label ?? l.kind)}</a></li>`).join('')}<li><a href="/ru/">Все проекты (projects.ma.cyou/ru/)</a></li><li><a href="${enPath}">English version</a></li><li><a href="https://ma.cyou/ru/">Главная (ma.cyou/ru/)</a></li></ul></nav></main>`,
    image: ogImage('projects', titleRu, summaryRu),
    imageAlt: `${titleRu}: ${clip(summaryRu, 120)}`,
    lastmod,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': repo ? 'SoftwareSourceCode' : 'CreativeWork',
        '@id': `${ruUrl}#project`,
        name: titleRu,
        description: summaryRu,
        url: ruUrl,
        inLanguage: 'ru',
        ...(repo ? { codeRepository: repo } : {}),
        ...(live ? { sameAs: live } : {}),
        ...(cover ? { image: origin + cover.src } : {}),
        keywords: project.tags?.join(', '),
        dateCreated: String(project.year),
        author: person,
      },
      breadcrumbs([
        { name: 'Проекты', url: `${origin}/ru/` },
        { name: titleRu, url: ruUrl },
      ]),
    ],
  }

  return [enPage, ruPage]
}

const pages: SeoPage[] = [
  {
    path: '/',
    lang: 'en',
    title: LIST_TITLE,
    description: LIST_DESCRIPTION,
    ogTitle: 'Projects by Timofey',
    alternates: listAlternates,
    keywords: 'Timofey Anashin, Mapagmataas, projects, Mavox, Mapulse, PocketCam, chat.ma.cyou, BINP, PostgreSQL, Redis, Rust, Vulkan, Linux, ma.cyou',
    noscript: `<main><h1>Projects by Timofey Anashin (Mapagmataas)</h1><p>${esc(LIST_DESCRIPTION)}</p><ul>${projects.map((p) => `<li><a href="/p/${esc(p.slug)}">${esc(p.title)}</a> — ${esc(p.summary)}</li>`).join('')}</ul><nav aria-label="ma.cyou sites"><ul><li><a href="https://ma.cyou/">Home (ma.cyou)</a></li><li><a href="https://me.ma.cyou/">Résumé (me.ma.cyou)</a></li><li><a href="https://pulse.ma.cyou/">Mapulse (pulse.ma.cyou)</a></li><li><a href="https://pocketcam.ma.cyou/">PocketCam (pocketcam.ma.cyou)</a></li><li><a href="https://chat.ma.cyou/">Chat (chat.ma.cyou)</a></li><li><a href="/ru/">Русская версия</a></li></ul></nav></main>`,
    image: ogImage('projects'),
    lastmod: listLastmod,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: 'Projects by Timofey',
        description: LIST_DESCRIPTION,
        url: `${origin}/`,
        inLanguage: 'en',
        author: person,
        mainEntity: {
          '@type': 'ItemList',
          itemListElement: projects.map((project, i) => ({ '@type': 'ListItem', position: i + 1, url: `${origin}/p/${project.slug}`, name: project.title })),
        },
      },
    ],
  },
  {
    path: '/ru/',
    lang: 'ru',
    title: LIST_TITLE_RU,
    description: LIST_DESCRIPTION_RU,
    ogTitle: 'Проекты Тимофея',
    alternates: listAlternates,
    keywords: 'Тимофей Анашин, Mapagmataas, проекты, Mavox, Mapulse, PocketCam, chat.ma.cyou, ИЯФ СО РАН, PostgreSQL, Redis, Rust, Vulkan, Linux, ma.cyou',
    noscript: `<main><h1>Проекты Тимофея Анашина (Mapagmataas)</h1><p>${esc(LIST_DESCRIPTION_RU)}</p><ul>${projects.map((p) => `<li><a href="/ru/p/${esc(p.slug)}">${esc(p.titleRu || p.title)}</a> — ${esc(p.summaryRu || p.summary)}</li>`).join('')}</ul><nav aria-label="Сайты ma.cyou"><ul><li><a href="https://ma.cyou/ru/">Главная (ma.cyou/ru/)</a></li><li><a href="https://me.ma.cyou/ru/">Резюме (me.ma.cyou/ru/)</a></li><li><a href="https://pulse.ma.cyou/ru/">Mapulse (pulse.ma.cyou/ru/)</a></li><li><a href="https://pocketcam.ma.cyou/ru/">PocketCam (pocketcam.ma.cyou/ru/)</a></li><li><a href="https://chat.ma.cyou/ru/">Чат (chat.ma.cyou/ru/)</a></li><li><a href="/">English version</a></li></ul></nav></main>`,
    image: ogImage('projects'),
    lastmod: listLastmod,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: 'Проекты Тимофея',
        description: LIST_DESCRIPTION_RU,
        url: `${origin}/ru/`,
        inLanguage: 'ru',
        author: person,
        mainEntity: {
          '@type': 'ItemList',
          itemListElement: projects.map((project, i) => ({ '@type': 'ListItem', position: i + 1, url: `${origin}/ru/p/${project.slug}`, name: project.titleRu || project.title })),
        },
      },
    ],
  },
  ...projects.flatMap(projectPages),
]

export default defineConfig({
  ...appViteDefaults(5175),
  plugins: [
    react(),
    tailwindcss(),
    i18nPreloadPlugin(),
    notFoundPlugin(pages.map((page) => page.path)),
    // per-route HTML for /, /ru/, /p/<slug> and /ru/p/<slug>, plus sitemap.xml
    seoPagesPlugin(origin, pages),
  ],
})
