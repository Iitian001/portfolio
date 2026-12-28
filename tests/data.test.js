// The project list is the one piece of data the whole site is built out of: the
// grid, the detail pages, the sitemap and the CreativeWork schemas all read it.
// A malformed entry there does not fail loudly — it renders a card with a broken
// image, or a detail page at a URL the sitemap never mentions.
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it, expect } from 'vitest';
import { projects, getProject } from '../src/data/projects';
import { openSource, mergedCount } from '../src/data/openSource';
import { emblems } from '../src/components/emblems';
import { certificates } from '../src/data/certificates';
import { skillGroups, skills } from '../src/data/skills';

describe('getProject', () => {
  it('finds a project by id', () => {
    expect(getProject('artbloom')?.title).toBe('ArtBloom');
  });

  // ProjectDetailPage relies on this: `undefined` is what renders the not-found
  // state instead of throwing on a property of nothing.
  it('returns undefined for an unknown id rather than throwing', () => {
    expect(getProject('nope')).toBeUndefined();
    expect(getProject(undefined)).toBeUndefined();
  });
});

describe('project entries', () => {
  // Duplicated ids would make one of the two unreachable: getProject returns the
  // first match, and both would claim the same URL in the sitemap.
  it('have unique ids', () => {
    const ids = projects.map((project) => project.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  // A missing id would produce the URL /project/undefined.
  it.each(projects.map((project) => [project.id, project]))(
    '%s carries the fields every page reads',
    (_id, project) => {
      expect(project.id).toMatch(/^[a-z0-9-]+$/);
      expect(project.title).toBeTruthy();
      expect(project.desc).toBeTruthy();
      expect(project.kind).toBeTruthy();
      expect(project.stack.length).toBeGreaterThan(0);
      expect(Object.keys(emblems)).toContain(project.emblem);
      expect(['pink', 'yellow', 'blue', 'red']).toContain(project.label);
    },
  );

  // Without both numbers the browser has no aspect ratio to reserve space with,
  // and the card jumps as the image decodes.
  it.each(projects.filter((project) => project.image).map((project) => [project.id, project]))(
    '%s declares real image dimensions',
    (_id, project) => {
      expect(Number.isInteger(project.width) && project.width > 0).toBe(true);
      expect(Number.isInteger(project.height) && project.height > 0).toBe(true);
    },
  );
});

describe('project links', () => {
  // A project either opens somewhere or says why it does not. What must never
  // happen is a button that leads a visitor to a private repository's 404.
  it.each(projects.map((project) => [project.id, project]))('%s', (_id, project) => {
    if (project.link) {
      expect(project.link).toMatch(/^https:\/\//);
      expect(['github', 'live']).toContain(project.linkType);
    } else {
      expect(project.status).toBeTruthy();
    }
    if (project.source) expect(project.source).toMatch(/^https:\/\/github\.com\//);
  });
});

describe('open source entries', () => {
  it('counts every pull request once', () => {
    const keys = openSource.flatMap(({ repo, pulls }) => pulls.map((pull) => `${repo}#${pull.number}`));
    expect(new Set(keys).size).toBe(keys.length);
    expect(mergedCount).toBe(keys.length);
  });

  it.each(openSource.map((entry) => [entry.name, entry]))('%s is complete and newest first', (_name, { repo, pulls }) => {
    expect(repo).toMatch(/^[\w-]+\/[\w-]+$/);
    for (const pull of pulls) {
      expect(pull.number).toBeGreaterThan(0);
      expect(pull.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(pull.title).toBeTruthy();
      expect(pull.summary).toBeTruthy();
    }
    const dates = pulls.map((pull) => pull.date);
    expect(dates).toEqual([...dates].sort().reverse());
  });
});

describe('certificate entries', () => {
  it.each(certificates.map((cert) => [cert.title, cert]))(
    '%s carries the fields the card reads',
    (_title, cert) => {
      expect(cert.issuer).toBeTruthy();
      expect(cert.image.startsWith('/')).toBe(true);
      expect(Number.isInteger(cert.width) && cert.width > 0).toBe(true);
      expect(Number.isInteger(cert.height) && cert.height > 0).toBe(true);
    },
  );

  // The Verify link and the hasCredential entry both key off this, so a `url`
  // that is present but empty would render a link to nowhere.
  it('either omits the credential URL or gives a real one', () => {
    for (const cert of certificates) {
      if ('url' in cert) expect(cert.url).toMatch(/^https:\/\//);
    }
  });
});

// Every image path above has to resolve to a file in public/. Nothing fails
// loudly when one does not: the pages catch the load error and swap in a text
// placeholder, so a typo'd filename looks like a deliberate design.
describe('images exist on disk', () => {
  const paths = [
    ...projects.flatMap((project) => project.image ?? []),
    ...certificates.map((cert) => cert.image),
    '/sketch-avatar.webp', // the Person schema's image, and the source of the portrait
    '/portrait.webp', // the hero label
    '/social-card.jpg',
    '/favicon.ico',
    '/favicon.svg',
    '/apple-touch-icon.png',
  ];

  it.each(paths)('%s', (path) => {
    expect(existsSync(join(process.cwd(), 'public', path))).toBe(true);
  });
});

describe('skills', () => {
  it('are the list the Person schema advertises as knowsAbout', () => {
    expect(skills.length).toBeGreaterThan(0);
    const colours = skillGroups.map((group) => group.color);
    for (const skill of skills) {
      expect(skill.name).toBeTruthy();
      // The key under the tray has to explain every match head in it.
      expect(colours).toContain(skill.color);
    }
  });
});
