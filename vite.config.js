import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import { plainText } from './src/lib/plainText.js'
import { buildSitemap } from './src/lib/sitemap.js'
import { graph, personSchema, projectSchema, websiteSchema } from './src/lib/structuredData.js'
import { projects } from './src/data/projects.js'

// Written into the served HTML, so crawlers that skip JavaScript see it all.
const served = () => ({
  name: 'served-content',
  transformIndexHtml(html, { filename }) {
    if (!filename.endsWith('index.html')) return html
    // `<` is escaped so no string in the data can close the script element.
    const data = JSON.stringify(graph(personSchema(), websiteSchema(), ...projects.map(projectSchema))).replace(/</g, '\\u003c')
    return {
      html: html.replace('</main>', () => `${plainText()}\n</main>`),
      tags: [{ tag: 'script', attrs: { type: 'application/ld+json' }, children: data, injectTo: 'head' }],
    }
  },
})

const sitemap = () => ({
  name: 'emit-sitemap',
  apply: 'build',
  generateBundle() {
    this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: buildSitemap() })
  },
})

export default defineConfig({
  appType: 'mpa',
  plugins: [served(), sitemap()],
  build: {
    // three.js alone is over the default warning
    chunkSizeWarningLimit: 900,
    rollupOptions: { input: { main: resolve('index.html'), notFound: resolve('404.html') } },
  },
  test: { pool: 'threads', environment: 'node', include: ['tests/**/*.test.js'] },
})
