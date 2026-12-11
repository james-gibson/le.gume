/**
 * The site's identity, derived once from package.json.
 *
 * A child seed renames itself by setting `homepage` (plus its own name and
 * content): every mount, origin, title, feed, llms.txt header, rules header,
 * isotope shortcut and source link follows from this file. The values used to be
 * literals in four starter scripts, which made "copy the seed and change its
 * name" a multi-file patch of files the seed owns (#3).
 *
 * `homepage` is the single declaration of where the site lives. `BASE` is what
 * vite and the prerenderer need, `SITE` is the canonical form, and the GitHub
 * repository (for edit links and "source") is derived from the Pages host,
 * falling back to `repository` in package.json for a custom domain.
 */
import { readFileSync } from 'node:fs'

const pkg = JSON.parse(readFileSync('package.json', 'utf8'))
const homepage = new URL(pkg.homepage)

/** Origin plus mount, no trailing slash: https://james-gibson.github.io/le.gume */
export const SITE = pkg.homepage.replace(/\/$/, '')

/** The mount, no trailing slash: /le.gume — empty at a domain root */
export const BASE = homepage.pathname.replace(/\/$/, '')

/** Display name in titles: npm's le-gume -> le.gume, the lab's house spelling */
export const NAME = pkg.name.replace(/^le-/, 'le.')

/** Source repository for edit/source links, or '' when it cannot be derived */
export const REPO = deriveRepo(homepage, pkg)

/** Short label for the same repository: owner/name */
export const REPO_LABEL = REPO.replace(/^https?:\/\/github\.com\//, '')

function deriveRepo(url, meta) {
  if (url.host.endsWith('.github.io')) {
    const owner = url.host.slice(0, -'.github.io'.length)
    const repo = url.pathname.split('/').filter(Boolean)[0]
    if (owner && repo) return `https://github.com/${owner}/${repo}`
  }
  const declared = typeof meta.repository === 'string' ? meta.repository : meta.repository?.url
  if (typeof declared === 'string' && declared) return declared.replace(/\.git$/, '').replace(/\/$/, '')
  return ''
}
