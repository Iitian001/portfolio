// The site is one page. Old addresses redirect into it (vercel.json).
import { site } from '../data/site.js';

export const buildSitemap = (today = new Date().toISOString().slice(0, 10)) => `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${site.url}/</loc>
    <lastmod>${today}</lastmod>
  </url>
</urlset>
`;
