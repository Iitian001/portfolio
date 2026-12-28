// Builds each world into one self-contained page: lab/dist/<world>/index.html.
import { build } from 'vite';
import { fileURLToPath } from 'node:url';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const here = fileURLToPath(new URL('.', import.meta.url));
const only = process.argv.slice(2);
for (const world of ['noise', 'marble', 'train', 'type'].filter((w) => !only.length || only.includes(w))) {
  const outDir = join(here, 'dist', world);
  await build({
    configFile: false, logLevel: 'warn', root: join(here, world), base: './', publicDir: false,
    build: { outDir, emptyOutDir: true, chunkSizeWarningLimit: 1500, assetsInlineLimit: 1e7, modulePreload: false },
  });
  const file = join(outDir, 'index.html');
  let script = '';
  const html = readFileSync(file, 'utf8')
    .replace(/<script type="module"[^>]*src="([^"]+)"><\/script>/, (_, src) => { script = readFileSync(join(outDir, src), 'utf8').replaceAll('</script', '<\\/script'); return ''; })
    .replace(/<link rel="stylesheet"[^>]*href="(\.\/[^"]+)">/, (_, href) => `<style>${readFileSync(join(outDir, href), 'utf8')}</style>`)
    .replace('</body>', () => `<script type="module">${script}</script>\n</body>`);
  writeFileSync(file, html);
  rmSync(join(outDir, 'assets'), { recursive: true, force: true });
}
