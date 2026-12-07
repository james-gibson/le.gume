/**
 * Route smoke test.
 *
 * Builds the app for Node and renders every route to a string. This catches the
 * failure a green `vite build` cannot: a route that throws while rendering, a
 * component whose props changed shape, a page whose Markdown no longer parses.
 *
 *   npm run smoke
 *
 * It is intentionally not part of `npm run build` — the guard is about the
 * published output, this is about the React tree.
 */
import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { App } from '../src/App'
import { PAGES, SECTIONS } from '../src/lib/content'

const routes = [
  '/',
  '/design',
  '/palette',
  ...PAGES.map((page) => `/${page.section}/${page.slug}`),
  '/this-route-does-not-exist',
]

let failures = 0
let homeHtml = ''

for (const route of routes) {
  try {
    const html = renderToString(
      <MemoryRouter initialEntries={[route]}>
        <App />
      </MemoryRouter>,
    )
    if (route === '/') homeHtml = html
    const heading = /<h1[^>]*>([\s\S]*?)<\/h1>/i
      .exec(html)?.[1]
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
    if (!heading) throw new Error('rendered without an <h1>')
    console.log(`  ok  ${route.padEnd(34)} ${heading.slice(0, 48)}`)
  } catch (error) {
    failures += 1
    console.error(`FAIL  ${route.padEnd(34)} ${(error as Error).message}`)
  }
}

/**
 * The MotionTicker used to render `0` into the server output and count up
 * after hydration. These are claims on the front page, not decoration: they
 * must be present before a script runs.
 */
for (const fact of [
  { label: 'Pages', value: PAGES.length },
  { label: 'Sections', value: SECTIONS.length },
  { label: 'Dependencies', value: 7 },
]) {
  const rendered = `data-rendered-value="${fact.value}"`
  if (!homeHtml.includes(rendered)) {
    failures += 1
    console.error(
      `FAIL  /                                  ${fact.label} missing rendered value ${fact.value}`,
    )
  } else {
    console.log(`  ok  /                                  ${fact.label} rendered as ${fact.value}`)
  }
}

/**
 * The phrase strip used to be a three-track marquee. The repeated tracks were
 * in the document, so a text extraction said the same phrase three times and
 * joined adjacent phrases into one token. These are house phrases, not
 * decoration: one readable copy is the whole claim.
 */
const homeText = homeHtml.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
const housePhrases = [
  'project seeds',
  'nuts and bolts',
  'peas in a pod',
  'the guide spills the beans',
]
for (const phrase of housePhrases) {
  const count = homeText.split(phrase).length - 1
  if (count !== 1) {
    failures += 1
    console.error(
      `FAIL  /                                  "${phrase}" rendered ${count} times, expected 1`,
    )
  } else {
    console.log(`  ok  /                                  "${phrase}" rendered once`)
  }
}

console.log(
  failures
    ? `\nsmoke: ${failures} of ${routes.length} routes failed`
    : `\nsmoke: ${routes.length} routes rendered`,
)
process.exit(failures ? 1 : 0)
