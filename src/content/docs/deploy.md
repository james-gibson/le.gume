---
title: Deploy
description: GitHub Pages on push, the base-path trap, and how to roll back in one commit.
order: 5
updated: 2026-12-11
tags: pages, ci, release
seeds: starter
---

# Deploy

Deployment is a workflow, not a ritual: every push to `main` builds the site, runs the guard,
and publishes `dist/`.

## The workflow

```yaml
# .github/workflows/deploy.yml (abridged)
on:
  push: { branches: [main] }
permissions:
  contents: read
  pages: write
  id-token: write
jobs:
  build:
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with: { node-version: '22', cache: npm }
      - run: npm ci
      - run: npm run build
      - uses: actions/configure-pages@v6
      - uses: actions/upload-pages-artifact@v5
        with: { path: dist }
  deploy:
    environment: github-pages
    steps:
      - uses: actions/deploy-pages@v5
```

Three properties of this shape are worth keeping:

- `npm ci` and the lockfile: the build you get is the build that was tested.
- The guard runs inside `npm run build`, so a failure stops the deploy rather than the reader.
- One artifact, one environment. There is no `gh-pages` branch to reconcile.

The versions are not incidental. A step pinned to an action major whose runtime
GitHub has retired still runs — with a warning, until it stops — so the guard
refuses one below the current floor (RULES-10). It reads this page too: every
`actions/*@vN` literal in `src/content/` must meet the same floor as the
workflow, because the example a child seed copies is the example that has to
work.

## Running level with the rules

A child seed vendors this repository's `upstream/rules.md` and defers to it
until it records an override. The vendored copy goes stale on its own, and the
cycle that notices is the release, not the build: a deploy that would publish
against an older rule list should refuse before it publishes.

In the child's deploy workflow, before the build:

```yaml
- run: npm ci
- run: npm run rules     # sync-upstream.mjs --check: compares rule lines, writes nothing
- run: npm run build
```

A moved rule exits non-zero and names it:

```text
rules: vendored 1111111, published 29d863e — this seed is behind
rules:   + RULES-08 A child seed defers to these rules until it records a local override, with a reason.
rules: run `npm run sync`, review the diff in upstream/rules.md, commit it, and rebuild
```

The repair is `npm run sync`, a review of the diff, a commit, and a rebuild —
one commit, not a rollback. It is deliberately **not** inside `npm run build`:
the build has to be reproducible from the checkout alone, so the rule arrives as
a commit rather than as a network read in the middle of a build. The catch-up
lives in the release, which is the cycle that actually publishes.

## Deep links are pages, not fallbacks

GitHub Pages answers an unknown path with `404.html` — and a 404 status, even when the body is
your app. A documentation site cannot live with that: link checkers, crawlers and "is this page
real" both read the status.

So `scripts/postbuild.mjs` writes one shell per route:

```text
dist/404.html                        everything unknown
dist/docs/quickstart/index.html      a real 200 for a real page
dist/design/index.html               the same, for the design route
```

The routes are derived from `src/content/**/*.md`, and the guard refuses a build where a content
file has no shell. Adding a page still means adding one Markdown file.

The expense is that every page is the identical shell: no per-page HTML, so nothing is
pre-rendered and crawlers see the same document everywhere. That is the trade this stack accepts
— if per-page HTML becomes a requirement, server-render each route at build time and hydrate.

A project site is served from `https://<owner>.github.io/<repo>/`, not from the domain root.
The mount has **one** declaration — `package.json.homepage` — and the build derives everything
else from it:

```json
// package.json
"homepage": "https://james-gibson.github.io/le.gume/"
```

```ts
// vite.config.ts — base comes from the same value, never a second literal
base: command === 'build' ? `${BASE}/` : '/'
```

```ts
// src/main.tsx
const basename = import.meta.env.BASE_URL.replace(/\/$/, '')
```

A rename is one value, not a hunt through four scripts: the prerendered hrefs, sitemap, `llms.txt`
headers, page titles, isotope shortcuts and the source links all read the derived identity
(`scripts/site.mjs`). The publish guard still compares the built asset paths with `homepage`, so a
half-done rename fails the build rather than landing every link one directory too high.

## Custom domain

1. Add `public/CNAME` containing the domain.
2. Set the domain in the repository's Pages settings.
3. Change `base` to `/` and rebuild.

The guard checks that `base` and the built asset paths agree, so a half-done domain migration
fails the build instead of half-working in production.

## Rollback

```bash
git revert <bad-commit>
git push
```

The workflow rebuilds the previous state. There is no artifact to restore and no cache to
clear — which is the entire argument for building on every push instead of publishing by hand.

## Where the vault fits

This site is part of a larger publishing cycle: the vault that holds the notes runs a sync step
that builds this repository and runs its guard, so a broken le.gume build surfaces there too.
The site does not import from the vault, and the vault does not inject content into it. The
coupling is one command and one exit code.
