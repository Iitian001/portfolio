import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { openSource } from '../src/data/openSource.js';

const page = readFileSync('index.html', 'utf8'), scenes = readFileSync('src/scenes.js', 'utf8'), main = readFileSync('src/main.js', 'utf8');
const order = [...scenes.matchAll(/^ {2}mk\('([\w-]+)'/gm)].map((m) => m[1]), sections = [...page.matchAll(/<section id="([\w-]+)"/g)].map((m) => m[1]);

describe('the blocks and the page', () => {
  // main.js pairs the two lists by position
  it('has one shape per section, in the same order', () => expect(order).toEqual(sections));
  it('gives every section a scroll length', () => expect(main.match(/HOLD = \[([^\]]+)\]/)[1].split(',')).toHaveLength(sections.length));
  it('has a picture for every template and prompt', () => {
    for (const [, id] of scenes.match(/PAGES = \[(.+?)\];/)[1].matchAll(/\['([\w-]+)',/g)) expect(existsSync(`src/media/t-${id}.webp`)).toBe(true);
    for (const [, id] of scenes.match(/PROMPTS = \[(.+?)\]\./)[1].matchAll(/\['([\w-]+)',/g)) expect(existsSync(`src/media/${id}.webp`)).toBe(true);
  });
  // swarm.js has room for twelve streams, five into the first river
  it('has a stream for every pull request', () => expect(openSource.map((o) => o.pulls.length)).toEqual([5, 7]));
});
