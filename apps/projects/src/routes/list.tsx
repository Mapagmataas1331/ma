import { loadProjects, projectCategories, type Project, type ProjectCategory } from '@ma/content'
import { isRuPath } from '@ma/i18n'
import { Badge, Card, EmptyState, PageHeader } from '@ma/ui/layout'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation } from 'react-router'
import { LIST_DESCRIPTION, LIST_DESCRIPTION_RU, LIST_TITLE, LIST_TITLE_RU, usePageHead } from '../head'
import { smallSrc } from './media'
import { prefetchProject } from './prefetch'

function localized(project: Project, ru: boolean) {
  return {
    title: ru && project.titleRu ? project.titleRu : project.title,
    summary: ru && project.summaryRu ? project.summaryRu : project.summary,
  }
}

function ProjectCard({ project, prefix, ru }: { project: Project; prefix: string; ru: boolean }) {
  const cover = project.images[0]
  return (
    <Link
      to={`${prefix}/p/${project.slug}`}
      className="ma-card-link group block"
      onPointerEnter={() => prefetchProject(project.slug)}
      onFocus={() => prefetchProject(project.slug)}
    >
      <Card className="h-full overflow-hidden">
        {cover ? (
          <div className="project-cover -mx-5 -mt-5 mb-4">
            <img src={smallSrc(cover)} width={cover.width} height={cover.height} alt="" loading="lazy" decoding="async" />
          </div>
        ) : null}
        <div className="mb-2 flex flex-wrap gap-2">
          {project.tags.slice(0, 3).map((tagName) => (
            <Badge key={tagName}>{tagName}</Badge>
          ))}
        </div>
        <h3 className="flex items-baseline gap-2 text-lg font-medium tracking-tight break-words">
          <span className="min-w-0 flex-1">{localized(project, ru).title}</span>
          <span className="ma-card-arrow shrink-0 text-base text-muted" aria-hidden>
            →
          </span>
        </h3>
        <p className="mt-1 font-mono text-xs text-muted tabular-nums">{project.year}</p>
        <p className="mt-2 text-sm leading-relaxed text-muted break-words">{localized(project, ru).summary}</p>
      </Card>
    </Link>
  )
}

export function ListPage() {
  const { t, i18n } = useTranslation('common')
  const { pathname } = useLocation()
  const ruRoute = isRuPath(pathname)
  const prefix = ruRoute ? '/ru' : ''
  const ru = i18n.language.startsWith('ru')
  const projects = useMemo(() => loadProjects(), [])
  const [category, setCategory] = useState<ProjectCategory | null>(null)
  const [tag, setTag] = useState<string | null>(null)

  const categoryCounts = useMemo(() => {
    const counts = new Map<ProjectCategory, number>()
    for (const cat of projectCategories) counts.set(cat, 0)
    for (const p of projects) counts.set(p.category, (counts.get(p.category) ?? 0) + 1)
    return counts
  }, [projects])

  const inCategory = useMemo(() => (category ? projects.filter((p) => p.category === category) : projects), [projects, category])
  const tags = useMemo(() => [...new Set(inCategory.flatMap((p) => p.tags))].sort(), [inCategory])
  const activeTag = tag && tags.includes(tag) ? tag : null
  const shown = useMemo(() => (activeTag ? inCategory.filter((p) => p.tags.includes(activeTag)) : inCategory), [inCategory, activeTag])

  const grouped = useMemo(
    () =>
      projectCategories
        .map((cat) => ({ cat, items: shown.filter((p) => p.category === cat) }))
        .filter((group) => group.items.length > 0),
    [shown],
  )

  usePageHead(ru ? LIST_TITLE_RU : LIST_TITLE, ru ? LIST_DESCRIPTION_RU : LIST_DESCRIPTION, ruRoute ? '/ru/' : '/')

  const selectCategory = (next: ProjectCategory | null) => {
    setCategory(next)
    setTag(null)
  }

  return (
    <div>
      <PageHeader eyebrow="projects.ma.cyou" title={t('projects')} lead={t('projectsLead')} />
      <div className="mb-3 flex flex-wrap gap-2" role="group" aria-label={t('filterByCategory')}>
        <button
          type="button"
          aria-pressed={category === null}
          onClick={() => selectCategory(null)}
          className={`ma-chip ${category === null ? 'ma-chip--active' : 'ma-chip--idle'}`}
        >
          {t('all')}
          <span className="ml-1.5 font-mono text-[11px] opacity-70 tabular-nums">{projects.length}</span>
        </button>
        {projectCategories.map((cat) => {
          const count = categoryCounts.get(cat) ?? 0
          if (count === 0) return null
          return (
            <button
              key={cat}
              type="button"
              aria-pressed={category === cat}
              onClick={() => selectCategory(cat)}
              className={`ma-chip ${category === cat ? 'ma-chip--active' : 'ma-chip--idle'}`}
            >
              {t(`projectCategory_${cat}`)}
              <span className="ml-1.5 font-mono text-[11px] opacity-70 tabular-nums">{count}</span>
            </button>
          )
        })}
      </div>
      <div className="mb-8 flex flex-wrap gap-1.5" role="group" aria-label={t('filterByTag')}>
        <button
          type="button"
          aria-pressed={activeTag === null}
          onClick={() => setTag(null)}
          className={`ma-chip text-xs ${activeTag === null ? 'ma-chip--active' : 'ma-chip--idle'}`}
        >
          {t('all')}
        </button>
        {tags.map((item) => (
          <button
            key={item}
            type="button"
            aria-pressed={activeTag === item}
            onClick={() => setTag(item)}
            className={`ma-chip text-xs ${activeTag === item ? 'ma-chip--active' : 'ma-chip--idle'}`}
          >
            {item}
          </button>
        ))}
      </div>
      {shown.length === 0 ? (
        <EmptyState
          title={t('nothingMatches')}
          body={t('projectsCategoryEmpty')}
          action={
            <button
              type="button"
              className="ma-focusable text-sm text-accent underline-offset-2 hover:underline"
              onClick={() => {
                setCategory(null)
                setTag(null)
              }}
            >
              {t('showAllProjects')}
            </button>
          }
        />
      ) : category === null ? (
        <div className="space-y-10">
          {grouped.map(({ cat, items }) => (
            <section key={cat} aria-labelledby={`cat-${cat}`}>
              <div className="mb-4 flex items-baseline gap-2.5 border-b border-line pb-2">
                <h2 id={`cat-${cat}`} className="text-base font-medium tracking-tight">
                  {t(`projectCategory_${cat}`)}
                </h2>
                <span className="font-mono text-xs text-muted tabular-nums">{items.length}</span>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                {items.map((project) => (
                  <ProjectCard key={project.slug} project={project} prefix={prefix} ru={ru} />
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {shown.map((project) => (
            <ProjectCard key={project.slug} project={project} prefix={prefix} ru={ru} />
          ))}
        </div>
      )}
    </div>
  )
}
