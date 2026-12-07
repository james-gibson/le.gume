#!/usr/bin/env node
/**
 * Rendered extractability.
 *
 * The build can be green while the rendered page says something different from
 * the source: a ticker can render `0`, a hidden marquee track can repeat a
 * phrase, or two elements can extract as one token because their tags carried
 * no whitespace. This pass reads the built HTML the way a text extractor does
 * and fails the build on claims that only survive in the React tree.
 *
 * It deliberately checks both extraction modes:
 *
 *   - tags replaced with a space, which is what a careful text extractor does;
 *   - tags deleted, which is what a naive one does and where `Pages0` appears.
 *
 * Zero dependencies, static, fails the build on high.
 *
 *   node scripts/rendered-extractability.mjs dist --fail-on high
 *   node scripts/rendered-extractability.mjs --self-test
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { extname, join, relative } from 'node:path'

const RULES = {
  'RENDER-001': ['high', 'authoritative value differs from its rendered text'],
  'RENDER-002': ['high', 'rendered text concatenates a claim token'],
  'RENDER-003': ['high', 'motion chrome appears inside article content'],
  'RENDER-004': ['high', 'agent handoff has no visible instruction'],
  'RENDER-005': ['high', 'home phrase strip renders a phrase more than once'],
}

const ORDER = { high: 0, medium: 1, low: 2 }

const NO_SPACE_CLAIMS = [
  ['Pages0', 'count and label have no separator'],
  ['Sections0', 'count and label have no separator'],
  ['Dependencies0', 'count and label have no separator'],
  ['Missing pieces0', 'count and label have no separator'],
  ['Verified0', 'status and value have no separator'],
  ['Conditional2', 'status and value have no separator'],
  ['Targets proved0', 'status and value have no separator'],
  ['project seedsnuts', 'adjacent house phrases have no separator'],
  ['nuts and boltspeas', 'adjacent house phrases have no separator'],
  ['peas in a podthe guide', 'adjacent house phrases have no separator'],
  ['Agapispublished', 'lettered heading has no word boundaries'],
  ['Theforkbudgetisafile', 'lettered heading has no word boundaries'],
]

const HOME_PHRASES = [
  'project seeds',
  'nuts and bolts',
  'peas in a pod',
  'the guide spills the beans',
]

const text = (html, separator) =>
  html
    .replace(/<[^>]+>/g, separator)
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim()

const article = (html) => /<article\b[\s\S]*?<\/article>/i.exec(html)?.[0] ?? ''

function audit(html, file, isHome = false) {
  const findings = []
  const hit = (rule, detail) => findings.push({ rule, file, detail })

  const noSpace = html.replace(/<[^>]+>/g, '')
  for (const [token, detail] of NO_SPACE_CLAIMS) {
    if (noSpace.includes(token)) hit('RENDER-002', `${token}: ${detail}`)
  }

  const content = article(html)
  if (content && /StillCalmFull|motion:\s*(?:still|calm|full)/i.test(text(content, ' '))) {
    hit('RENDER-003', 'motion controls extracted as article prose')
  }

  const valuePattern =
    /<span[^>]*\bdata-rendered-value="([^"]+)"[^>]*>([\s\S]*?)<\/span>/gi
  for (const match of html.matchAll(valuePattern)) {
    const expected = match[1].trim()
    const rendered = text(match[2], ' ')
    if (rendered !== expected) {
      hit('RENDER-001', `data-rendered-value="${expected}" rendered as "${rendered}"`)
    }
  }

  if (file.endsWith('seeds/voice.html')) {
    const agentSection =
      /<h2[^>]*>\s*Instructions for an agent\s*<\/h2>([\s\S]{0,1200})/i.exec(content)?.[1] ?? ''
    if (!agentSection) {
      hit('RENDER-004', 'the voice page has no visible agent instruction heading')
    } else if (!/falsif/i.test(agentSection)) {
      hit('RENDER-004', 'the agent instruction heading has no falsification test under it')
    }
  }

  if (isHome) {
    const homeText = text(html, ' ')
    for (const phrase of HOME_PHRASES) {
      const count = homeText.split(phrase).length - 1
      if (count !== 1) {
        hit('RENDER-005', `"${phrase}" rendered ${count} times, expected 1`)
      }
    }
  }

  return findings
}

const args = process.argv.slice(2)
const selfTest = args.includes('--self-test')
const failOnIndex = args.indexOf('--fail-on')
const failOn = failOnIndex > -1 ? args[failOnIndex + 1] : 'high'
const failOnRank = ORDER[failOn] ?? 0

if (selfTest) {
  const fixture = `
    <main>
      <p><span data-rendered-value="7">0</span> Pages0</p>
      <p>project seedsnuts and bolts</p>
      <article>StillCalmFull</article>
    </main>
  `
  const findings = audit(fixture, 'fixture.html')
  if (!findings.length) {
    console.error('rendered-extractability: self-test did not fail the broken fixture')
    process.exit(1)
  }
  console.log(`rendered-extractability: self-test caught ${findings.length} finding(s)`)
  process.exit(0)
}

const root = args.find((arg) => !arg.startsWith('--')) ?? 'dist'
if (!existsSync(root)) {
  console.error(`rendered-extractability: ${root} does not exist — build first`)
  process.exit(2)
}

const files = []
;(function walk(dir) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) walk(full)
    else if (extname(full) === '.html') files.push(full)
  }
})(root)

const findings = []
for (const file of files) {
  const rel = relative(root, file).replaceAll('\\', '/')
  findings.push(...audit(readFileSync(file, 'utf8'), rel, rel === 'index.html'))
}

findings.sort(
  (a, b) => ORDER[RULES[a.rule][0]] - ORDER[RULES[b.rule][0]] || a.file.localeCompare(b.file),
)

for (const finding of findings) {
  console.log(`  ${finding.rule} ${finding.file}: ${finding.detail}`)
}

const gating = findings.filter((finding) => ORDER[RULES[finding.rule][0]] <= failOnRank)
console.log(
  `\nrendered-extractability: ${files.length} page(s), ${findings.length} finding(s), ${gating.length} gating`,
)
process.exit(gating.length ? 1 : 0)
