#!/usr/bin/env node
/**
 * Renders the raster icons and the social share card from the real site.
 *
 *   npm run dev -- --port 5199
 *   node scripts/build-images.cjs http://localhost:5199
 *
 * Needs Playwright with Chromium, which is not a dependency of this project
 * because the output is committed and only changes with the design.
 *
 * public/favicon.svg is the source of every icon. The card is the home page's
 * hero at 1200x630 without its controls, so it cannot drift from the site. It is
 * a JPEG because several social scrapers still refuse WebP.
 */
const { readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');
const { chromium } = require('playwright');

const site = process.argv[2] ?? 'http://localhost:5173';
const out = (name) => join(__dirname, '..', 'public', name);

/** An .ico holding PNGs: a 6-byte header, a 16-byte entry each, then the files. */
const ico = (images) => {
  const head = Buffer.alloc(6 + images.length * 16);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(images.length, 4);
  let offset = head.length;
  images.forEach(({ size, png }, i) => {
    const at = 6 + i * 16;
    head.writeUInt8(size, at);
    head.writeUInt8(size, at + 1);
    head.writeUInt16LE(1, at + 4);
    head.writeUInt16LE(32, at + 6);
    head.writeUInt32LE(png.length, at + 8);
    head.writeUInt32LE(offset, at + 12);
    offset += png.length;
  });
  return Buffer.concat([head, ...images.map(({ png }) => png)]);
};

(async () => {
  const browser = await chromium.launch();
  const svg = readFileSync(out('favicon.svg'), 'utf8');

  const icon = async (size, square) => {
    const page = await browser.newPage({ viewport: { width: size, height: size } });
    // iOS rounds the corners itself, so the touch icon fills its square.
    await page.setContent(`<style>*{margin:0}body{background:${square ? '#d93a26' : 'transparent'}}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`);
    const png = await page.screenshot({ omitBackground: !square });
    await page.close();
    return png;
  };

  const small = [];
  for (const size of [16, 32, 48]) small.push({ size, png: await icon(size) });
  writeFileSync(out('favicon.ico'), ico(small));
  writeFileSync(out('icon-192.png'), await icon(192));
  writeFileSync(out('icon-512.png'), await icon(512));
  writeFileSync(out('apple-touch-icon.png'), await icon(180, true));

  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, colorScheme: 'light', reducedMotion: 'reduce' });
  await page.goto(site, { waitUntil: 'networkidle' });
  await page.addStyleTag({
    content: `.mb-header,.mb-hero .mb-actions,.mb-hero-status,.mb-strike-note{display:none!important}
      .mb-hero{margin:0;padding:0;height:630px}.mb-hero-grid{height:630px;padding:0}
      .mb-hero-figure{width:480px}.mb-hero h1{font-size:100px}.mb-hero-role{font-size:27px}.mb-lead{font-size:23px}`,
  });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: out('social-card.jpg'), type: 'jpeg', quality: 88 });
  await browser.close();
})();
