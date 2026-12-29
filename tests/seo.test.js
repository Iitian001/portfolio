import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import vercel from '../vercel.json';
import { openSource } from '../src/data/openSource.js';
import { projects } from '../src/data/projects.js';
import { site } from '../src/data/site.js';
import { plainText } from '../src/lib/plainText.js';
import { buildSitemap } from '../src/lib/sitemap.js';
import { graph, personSchema, projectSchema, websiteSchema } from '../src/lib/structuredData.js';

const page = readFileSync('index.html', 'utf8');
const ids = new Set([...page.matchAll(/ id="([\w-]+)"/g)].map((m) => m[1]));

describe('old addresses', () => {
  const rule = (path) => vercel.redirects.slice(1).find(({ source }) => new RegExp(`^${source.replace(/:\w+/g, '[^/]+')}$`).test(path));
  it.each(['/projects', '/certificates', '/project/artbloom', '/project/ui-artbloom', '/project/local-dive', '/project/design-craft', '/project/autogpt', '/project/bloom-chat', '/project/n8n'])('%s lands on a section that exists', (path) => {
    expect(ids).toContain(rule(path).destination.replace('/#', ''));
  });
  // Branch previews must stay viewable; every other vercel.app host goes to the domain
  it('sends vercel.app to the domain, except branch previews', () => {
    const host = new RegExp(`^${vercel.redirects[0].has[0].value}$`);
    expect(host.test('portfolio.vercel.app')).toBe(true);
    expect(host.test('portfolio-git-redesign-someone.vercel.app')).toBe(false);
  });
});

describe('what crawlers read', () => {
  const doc = graph(personSchema(), websiteSchema(), ...projects.map(projectSchema));
  it('points every project at its own section', () => {
    for (const p of projects) expect(ids).toContain(projectSchema(p).url.split('#')[1]);
  });
  it('defines every node it refers to', () => {
    const defined = new Set(doc['@graph'].map((n) => n['@id']));
    for (const n of doc['@graph']) for (const k of ['author', 'publisher', 'isPartOf']) if (n[k]) expect(defined).toContain(n[k]['@id']);
  });
  it('claims no link for work that is not public', () => {
    for (const p of projects) expect('sameAs' in projectSchema(p)).toBe(Boolean(p.link));
  });
  it('lists every pull request without JavaScript', () => {
    for (const { pulls } of openSource) for (const p of pulls) expect(plainText()).toContain(`/pull/${p.number}"`);
  });
  it('has a sitemap for the one page', () => expect(buildSitemap('2026-01-01')).toContain(`<loc>${site.url}/</loc>`));
});

describe('files the page asks for', () => {
  it.each([...page.matchAll(/(?:href|content)="(?:https:\/\/shreyashmishra\.in)?(\/[\w./-]+\.\w+)(?:\?v=\d+)?"/g)].map((m) => [m[1]]))('%s exists', (path) => {
    expect(existsSync(path.startsWith('/src/') ? path.slice(1) : `public${path}`)).toBe(true);
  });
});
