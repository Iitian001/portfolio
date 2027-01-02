// The open-source record is a set of public claims about other people's
// repositories, so the shape of each entry is pinned down here: a wrong number
// or a missing upstream would render as a confident link to nowhere.

import { describe, it, expect } from 'vitest';
import {
  TYPE_LABEL,
  formatMerged,
  getUpstream,
  issueUrl,
  mergedListUrl,
  mergedPulls,
  pullUrl,
  pulls,
  pullsFor,
  upstreams,
} from '../src/data/openSource';
import { projects, sourceLabelOf } from '../src/data/projects';

describe('upstream projects', () => {
  it('are AutoGPT and TurboLLM, and nothing else', () => {
    expect(upstreams.map((upstream) => upstream.repo)).toEqual([
      'Significant-Gravitas/AutoGPT',
      'mohitsoni48/TurboLLM',
    ]);
  });

  it('each have at least one merged pull request', () => {
    for (const upstream of upstreams) {
      expect(pullsFor(upstream.id).length).toBeGreaterThan(0);
    }
  });

  it('link to GitHub\'s own list of the merged pull requests', () => {
    expect(mergedListUrl(upstreams[0])).toBe(
      'https://github.com/Significant-Gravitas/AutoGPT/pulls?q=is%3Apr%20is%3Amerged%20author%3AIitian001',
    );
  });
});

describe('merged pull requests', () => {
  it('number thirteen: six in AutoGPT and seven in TurboLLM', () => {
    expect(pulls).toHaveLength(13);
    expect(pullsFor('autogpt')).toHaveLength(6);
    expect(pullsFor('turbollm')).toHaveLength(7);
  });

  it('all belong to a listed upstream', () => {
    for (const pull of pulls) expect(getUpstream(pull.upstream)).toBeDefined();
  });

  // Two entries with one number would be one pull request claimed twice.
  it('are unique within a project', () => {
    const keys = pulls.map((pull) => `${pull.upstream}#${pull.number}`);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it.each(pulls.map((pull) => [`${pull.upstream}#${pull.number}`, pull]))(
    '%s carries the fields the ledger reads',
    (_key, pull) => {
      expect(Number.isInteger(pull.number) && pull.number > 0).toBe(true);
      expect(pull.title).toBeTruthy();
      expect(pull.mergedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(Object.keys(TYPE_LABEL)).toContain(pull.type);
      expect(pull.area).toBeTruthy();
      expect(pull.summary.length).toBeGreaterThan(40);
      expect(pull.details.length).toBeGreaterThan(0);
      // An odd count would leave one code span open to the end of the string.
      for (const text of [pull.summary, ...pull.details]) {
        expect(text.split('`').length % 2).toBe(1);
      }
    },
  );

  it('link to the pull request and, when there is one, its issue', () => {
    const fork = pulls.find((pull) => pull.number === 337);
    expect(pullUrl(fork)).toBe('https://github.com/mohitsoni48/TurboLLM/pull/337');
    expect(issueUrl(fork)).toBe('https://github.com/mohitsoni48/TurboLLM/issues/323');

    const noIssue = pulls.find((pull) => !pull.issue);
    expect(issueUrl(noIssue)).toBeUndefined();
  });

  it('sort newest first across both projects, without reordering the source', () => {
    const before = pulls.map((pull) => pull.number);
    const dates = mergedPulls().map((pull) => pull.mergedAt);
    expect(dates).toEqual([...dates].sort().reverse());
    expect(pulls.map((pull) => pull.number)).toEqual(before);
  });
});

describe('formatMerged', () => {
  // Built from the string, not a Date: `new Date('2026-12-30')` is midnight UTC,
  // which is still the 29th anywhere west of Greenwich.
  it('formats the day it was given', () => {
    expect(formatMerged('2026-12-30')).toBe('30 Dec 2026');
    expect(formatMerged('2026-07-03')).toBe('3 Jul 2026');
  });
});

describe('sourceLabelOf', () => {
  const labelled = (id) => sourceLabelOf(projects.find((project) => project.id === id));

  it('says open source only for an open-source licence', () => {
    expect(labelled('ui-artbloom')).toBe('Open source · MIT');
    expect(labelled('jarvis')).toBe('Source available · PolyForm Noncommercial');
  });

  it('says public source when the repository has no licence file', () => {
    expect(labelled('bloom-stock')).toBe('Public source');
  });

  it('says nothing for a project whose code is not public', () => {
    expect(labelled('artbloom')).toBeUndefined();
  });
});
