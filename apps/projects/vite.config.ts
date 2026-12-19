import { readdirSync, readFileSync } from 'node:fs'
import { appViteDefaults, breadcrumbs, clip, gitLastModified, i18nPreloadPlugin, notFoundPlugin, ogImage, person, seoPagesPlugin, type SeoPage } from '@ma/config/vite'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { parseFrontMatter } from '../../packages/content/src/frontmatter'
import { LIST_DESCRIPTION, LIST_TITLE, ORIGIN, projectTitle } from './src/head'

const origin = ORIGIN
const contentDir = new URL('../../packages/content/src/projects/', import.meta.url)

interface ProjectMeta {
  slug: string
  title: string
  summary: string
  year: number
  tags?: string[]
  links?: { label?: string; href: string; kind: string }[]
  images?: { src: string; alt: string }[]
}

const esc = (v: string) => v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

// Same frontmatter the app bundles (packages/content), read at build time for the static head tags.
const projects = readdirSync(contentDir)
  .filter((file) => file.endsWith('.md'))
  .map((file) => parseFrontMatter(readFileSync(new URL(file, contentDir), 'utf8')).data as unknown as ProjectMeta)
  .sort((a, b) => b.year - a.year || a.title.localeCompare(b.title))

const listTitle = LIST_TITLE
const listDescription = LIST_DESCRIPTION

function projectPage(project: ProjectMeta): SeoPage {
  const url = `${origin}/p/${project.slug}`
  const repo = project.links?.find((link) => link.kind === 'github')?.href
  const live = project.links?.find((link) => link.kind === 'live')?.href
  const cover = project.images?.[0]
  return {
    path: `/p/${project.slug}`,
    title: projectTitle(project.title),
    description: clip(project.summary, 160),
    ogTitle: project.title,
    type: 'article',
    keywords: [project.title, ...(project.tags ?? []), 'Timofey Anashin', 'Mapagmataas', 'ma.cyou'].join(', '),
    noscript: `<main><h1>${esc(project.title)}</h1><p>${esc(project.summary)}</p>${project.tags?.length ? `<p>Tags: ${esc(project.tags.join(', '))}</p>` : ''}<nav aria-label="Project links"><ul>${(project.links ?? []).map((l) => `<li><a href="${esc(l.href)}">${esc(l.label ?? l.kind)}</a></li>`).join('')}<li><a href="/">All projects (projects.ma.cyou)</a></li><li><a href="https://ma.cyou/">Home (ma.cyou)</a></li></ul></nav></main>`,
    image: ogImage('projects', project.title, project.summary),
    imageAlt: `${project.title}: ${clip(project.summary, 120)}`,
    lastmod: gitLastModified([`packages/content/src/projects/${project.slug}.md`, `packages/content/src/projects/details/${project.slug}.md`]),
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': repo ? 'SoftwareSourceCode' : 'CreativeWork',
        '@id': `${url}#project`,
        name: project.title,
        description: project.summary,
        url,
        ...(repo ? { codeRepository: repo } : {}),
        ...(live ? { sameAs: live } : {}),
        ...(cover ? { image: origin + cover.src } : {}),
        keywords: project.tags?.join(', '),
        dateCreated: String(project.year),
        author: person,
      },
      breadcrumbs([
        { name: 'Projects', url: `${origin}/` },
        { name: project.title, url },
      ]),
    ],
  }
}

const pages: SeoPage[] = [
  {
    path: '/',
    title: listTitle,
    description: listDescription,
    ogTitle: 'Projects by Timofey',
    keywords: 'Timofey Anashin, Mapagmataas, projects, Mapulse, PocketCam, chat.ma.cyou, BINP, PostgreSQL, Redis, Rust, Linux, ma.cyou',
    noscript: `<main><h1>Projects by Timofey Anashin (Mapagmataas)</h1><p>${esc(listDescription)}</p><ul>${projects.map((p) => `<li><a href="/p/${esc(p.slug)}">${esc(p.title)}</a> — ${esc(p.summary)}</li>`).join('')}</ul><nav aria-label="ma.cyou sites"><ul><li><a href="https://ma.cyou/">Home (ma.cyou)</a></li><li><a href="https://me.ma.cyou/">Résumé (me.ma.cyou)</a></li><li><a href="https://pulse.ma.cyou/">Mapulse (pulse.ma.cyou)</a></li><li><a href="https://pocketcam.ma.cyou/">PocketCam (pocketcam.ma.cyou)</a></li><li><a href="https://chat.ma.cyou/">Chat (chat.ma.cyou)</a></li></ul></nav></main>`,
    image: ogImage('projects'),
    lastmod: gitLastModified(['packages/content/src/projects', 'apps/projects/src']),
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: 'Projects by Timofey',
        description: listDescription,
        url: `${origin}/`,
        author: person,
        mainEntity: {
          '@type': 'ItemList',
          itemListElement: projects.map((project, i) => ({ '@type': 'ListItem', position: i + 1, url: `${origin}/p/${project.slug}`, name: project.title })),
        },
      },
    ],
  },
  ...projects.map(projectPage),
]

export default defineConfig({
  ...appViteDefaults(5175),
  plugins: [
    react(),
    tailwindcss(),
    i18nPreloadPlugin(),
    notFoundPlugin(pages.map((page) => page.path)),
    // per-route HTML for / and every /p/<slug>, plus sitemap.xml (see packages/config/seo.ts)
    seoPagesPlugin(origin, pages),
  ],
})
