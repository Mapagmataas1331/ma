// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { clip, hreflangAlternates, ogImage, renderHead, sitemapXml } from './vite'

const template = `<html lang="en"><head>
    <title>old</title>
    <meta name="description" content="old" />
    <meta property="og:url" content="https://x.test/" />
    <meta property="og:title" content="old" />
    <meta name="twitter:title" content="old" />
    <link rel="canonical" href="https://x.test/" />
  </head><body></body></html>`

describe('renderHead', () => {
  const html = renderHead(template, 'https://x.test', {
    path: '/p/a',
    title: 'A & "B" · x',
    description: 'About <a>',
    image: ogImage('projects', 'A', 'sub'),
    jsonLd: [{ '@type': 'Thing', name: '</script><x>' }],
  })

  it('replaces title, description, canonical and social tags', () => {
    expect(html).toContain('<title>A &amp; "B" · x</title>')
    expect(html).toContain('<meta name="description" content="About &lt;a&gt;" />')
    expect(html).toContain('<link rel="canonical" href="https://x.test/p/a" />')
    expect(html).toContain('<meta property="og:url" content="https://x.test/p/a" />')
    expect(html).toContain('<meta property="og:title" content="A &amp; &quot;B&quot; · x" />')
    expect(html).toContain('<meta property="og:image" content="https://api.ma.cyou/v1/og?site=projects&amp;title=A&amp;subtitle=sub" />')
    expect(html.match(/og:title/g)).toHaveLength(1)
    expect(html).not.toContain('content="old"')
  })

  it('emits JSON-LD that cannot close its script tag', () => {
    expect(html).toContain('<script type="application/ld+json">{"@type":"Thing","name":"\\u003c/script>\\u003cx>"}</script>')
  })

  it('marks noindex pages and leaves them out of the sitemap', () => {
    expect(renderHead(template, 'https://x.test', { path: '/d', title: 't', description: 'd', noindex: true })).toContain('<meta name="robots" content="noindex" />')
    const xml = sitemapXml('https://x.test/', [
      { path: '/', title: '', description: '', lastmod: '2026-10-01' },
      { path: '/d', title: '', description: '', noindex: true },
    ])
    expect(xml).toContain('<url><loc>https://x.test/</loc><lastmod>2026-10-01</lastmod></url>')
    expect(xml).not.toContain('/d<')
  })

  it('adds standard SEO meta tags and optional noscript fallback', () => {
    const withMeta = renderHead('<html lang="en"><head><title>t</title></head><body><div id="root"></div></body></html>', 'https://x.test', {
      path: '/p/x',
      title: 'X',
      description: 'Desc',
      keywords: 'rust, vulkan',
      noscript: '<main><h1>X</h1></main>',
    })
    expect(withMeta).toContain('<meta name="author" content="Timofey Anashin (Mapagmataas)" />')
    expect(withMeta).toContain('<meta name="keywords" content="rust, vulkan" />')
    expect(withMeta).toContain('<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />')
    expect(withMeta).toContain('<meta name="color-scheme" content="dark light" />')
    expect(withMeta).toContain('<meta property="og:site_name" content="ma.cyou" />')
    expect(withMeta).toContain('<noscript><main><h1>X</h1></main></noscript>')
  })

  it('renders Russian lang, og:locale, hreflang alternates, and xhtml:link sitemap entries', () => {
    const alternates = hreflangAlternates('https://x.test', '/', '/ru/')
    const ruHtml = renderHead(template, 'https://x.test', {
      path: '/ru/',
      lang: 'ru',
      title: 'Тест',
      description: 'Описание',
      alternates,
    })
    expect(ruHtml).toContain('<html lang="ru">')
    expect(ruHtml).toContain('<meta property="og:locale" content="ru_RU" />')
    expect(ruHtml).toContain('<meta property="og:locale:alternate" content="en_US" />')
    expect(ruHtml).toContain('<link rel="canonical" href="https://x.test/ru/" />')
    expect(ruHtml).toContain('<link rel="alternate" hreflang="en" href="https://x.test/" />')
    expect(ruHtml).toContain('<link rel="alternate" hreflang="ru" href="https://x.test/ru/" />')
    expect(ruHtml).toContain('<link rel="alternate" hreflang="x-default" href="https://x.test/" />')

    const xml = sitemapXml('https://x.test', [
      { path: '/', title: '', description: '', lastmod: '2026-12-19', alternates },
      { path: '/ru/', lang: 'ru', title: '', description: '', lastmod: '2026-12-19', alternates },
    ])
    expect(xml).toContain('xmlns:xhtml="http://www.w3.org/1999/xhtml"')
    expect(xml).toContain('<xhtml:link rel="alternate" hreflang="ru" href="https://x.test/ru/"/>')
  })
})

describe('clip', () => {
  it('cuts on a word boundary', () => {
    expect(clip('alpha beta gamma delta', 18)).toBe('alpha beta gamma…')
    expect(clip('short', 12)).toBe('short')
  })
})
