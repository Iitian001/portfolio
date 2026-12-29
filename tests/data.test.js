import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { certificates } from '../src/data/certificates.js';
import { mergedCount, openSource, pullUrl } from '../src/data/openSource.js';
import { projects } from '../src/data/projects.js';
import { skillGroups, skills } from '../src/data/skills.js';

const page = readFileSync('index.html', 'utf8');

describe('projects', () => {
  it.each(projects.map((p) => [p.id, p]))('%s is on the page with its description and links', (_id, p) => {
    expect(page).toContain(p.title);
    expect(page).toContain(p.desc.split('. ')[0].slice(3));
    for (const url of [p.link, p.source].filter(Boolean)) expect(page).toContain(`href="${url}"`);
    // Either it opens somewhere or the page says why it does not
    if (!p.link) expect(page).toContain(p.status);
  });
});

describe('open source', () => {
  it('counts every pull request once, newest first', () => {
    const keys = openSource.flatMap(({ repo, pulls }) => pulls.map((p) => `${repo}#${p.number}`));
    expect(new Set(keys).size).toBe(mergedCount);
    for (const { pulls } of openSource) expect(pulls.map((p) => p.date)).toEqual(pulls.map((p) => p.date).sort().reverse());
  });
  // merged.js draws one scene per pull request, keyed by number
  it('has a scene for every pull request', () => {
    const scenes = readFileSync('src/merged.js', 'utf8');
    for (const { repo, pulls } of openSource) for (const p of pulls) {
      expect(scenes).toContain(String(p.number));
      expect(pullUrl(repo, p.number)).toBe(`https://github.com/${repo}/pull/${p.number}`);
    }
  });
});

describe('skills and certificates', () => {
  it('gives every skill a known group and no duplicates', () => {
    const colors = skillGroups.map((g) => g.color);
    for (const k of skills) expect(colors).toContain(k.color);
    expect(new Set(skills.map((k) => k.name)).size).toBe(skills.length);
  });
  it('has a picture for every certificate', () => certificates.forEach((_, i) => expect(existsSync(`src/media/cert${i + 1}.webp`)).toBe(true)));
});
