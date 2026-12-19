// Project page slugs without the Markdown bodies, for pages that only link to projects (the résumé).
// projects.test.ts checks this list against packages/content/src/projects/*.md.
export const projectSlugs = [
  'binp-platform',
  'chat',
  'db-configs',
  'db-plots',
  'mapulse',
  'materials-tracker',
  'mavox',
  'pocketcam',
  'redis-grafana',
  'reverse-proxy',
] as const
