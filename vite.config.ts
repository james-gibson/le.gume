import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
// @ts-expect-error — a plain build-time module, not part of the app's types
import { BASE, NAME, REPO, SITE } from './scripts/site.mjs'

// GitHub Pages serves a project site from /<repo>/, so production builds are
// mounted there. Both the mount and the origin come from package.json
// `homepage` — the one declaration of where this site lives — so a child seed
// renames itself by changing that value, not by patching starter scripts (#3).
// Dev keeps the root so local URLs stay short.
//
// The identity constants reach the client bundle through `define`; index.html
// is a static file, so a small plugin substitutes the same values into it.
export default defineConfig(({ command }) => ({
  base: command === 'build' ? `${BASE}/` : '/',
  define: {
    __SITE_ORIGIN__: JSON.stringify(SITE),
    __SITE_NAME__: JSON.stringify(NAME),
    __SITE_REPO__: JSON.stringify(REPO),
  },
  plugins: [react(), tailwindcss(), siteIdentity()],
  build: {
    outDir: 'dist',
    sourcemap: false,
    // fancy-ui is the bulk of the bundle; keeping it in its own chunk lets the
    // app code and the router cache separately from the vendor UI.
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        manualChunks(id: string) {
          if (id.includes('node_modules/fancy-ui-react')) return 'vendor-ui'
          if (id.includes('node_modules/react-markdown') || id.includes('node_modules/remark') || id.includes('node_modules/micromark') || id.includes('node_modules/unified'))
            return 'vendor-markdown'
          if (id.includes('node_modules/react')) return 'vendor-react'
        },
      },
    },
  },
}))

function siteIdentity(): Plugin {
  return {
    name: 'site-identity',
    enforce: 'pre',
    transformIndexHtml(html: string) {
      return html
        .replaceAll('%SITE_ORIGIN%', SITE)
        .replaceAll('%SITE_NAME%', NAME)
    },
  }
}
