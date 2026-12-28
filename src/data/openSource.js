// Pull requests by Iitian001 that were merged into other people's projects.
//
// Copied from GitHub on 28 December 2026, from this search:
//   is:pr is:merged author:Iitian001 repo:<repo>
// `title` is a plain-language version of the PR title. `date` is the merge date.
// Newest first, which a test checks. Stars drift, so they are rounded and dated.
export const openSource = [
  {
    repo: 'Significant-Gravitas/AutoGPT',
    name: 'AutoGPT',
    about: 'The open-source platform for building and running AI agents.',
    stars: '189k',
    cover: 'blue',
    pulls: [
      {
        number: 16573,
        date: '2026-12-24',
        title: 'File rows come out one by one',
        summary: 'With a delimiter set, the file-reading block now passes on each row as its own output instead of one joined string.',
      },
      {
        number: 17263,
        date: '2026-12-24',
        title: 'Sub-session IDs work wherever you copy them from',
        summary: 'Looking up a sub-session result now accepts the ID exactly as the run step returned it, with the same access checks.',
      },
      {
        number: 16881,
        date: '2026-11-20',
        title: 'Rejecting an old version keeps the live one live',
        summary: 'Turning down an older Marketplace version no longer downgrades the listing people are using.',
      },
      {
        number: 16572,
        date: '2026-11-17',
        title: 'Parallel Search sits with its own provider',
        summary: 'Grouped the Parallel Search integration with the native Parallel provider and its API key.',
      },
      {
        number: 13666,
        date: '2026-07-23',
        title: '“Most Recently Ran” sorting in the Library',
        summary: 'Sort your agents by when they last ran. Shipped in platform beta v0.6.70.',
      },
    ],
  },
  {
    repo: 'mohitsoni48/TurboLLM',
    name: 'TurboLLM',
    about: 'A local AI workspace: models, chat and a coding agent on your own PC.',
    stars: '308',
    cover: 'red',
    pulls: [
      {
        number: 391,
        date: '2026-12-17',
        title: 'Voice turns with moshi.cpp',
        summary: 'An experimental engine that sends a recorded voice turn to PersonaPlex and saves the reply and transcript in the chat.',
      },
      {
        number: 371,
        date: '2026-12-17',
        title: 'The Strata engine',
        summary: 'An experimental engine with pinned, checksum-verified installs, for GGUF files that only Strata can load.',
      },
      {
        number: 378,
        date: '2026-12-17',
        title: '1Cat-vLLM for the Tesla V100',
        summary: 'Added the vLLM fork for NVIDIA’s Tesla V100 as its own engine, installed in its own environment.',
      },
      {
        number: 337,
        date: '2026-11-23',
        title: 'Fork a chat from any message',
        summary: 'Copy a chat or Code session up to a chosen message into a new one. The original stays as it was.',
      },
      {
        number: 336,
        date: '2026-11-23',
        title: 'Builds that fit your memory',
        summary: 'In-app engine builds now pick their job count from free memory and CPUs, so they don’t run the machine out of memory.',
      },
      {
        number: 321,
        date: '2026-11-17',
        title: 'Faster replay of long replies',
        summary: 'Reopening a chat mid-reply now takes near-linear time instead of quadratic.',
      },
      {
        number: 310,
        date: '2026-11-14',
        title: 'A right-click menu on desktop',
        summary: 'Edit actions in text fields, Copy for selected text and Copy Link for links.',
      },
    ],
  },
];

export const pullUrl = (repo, number) => `https://github.com/${repo}/pull/${number}`;
export const mergedListUrl = (repo) =>
  `https://github.com/${repo}/pulls?q=${encodeURIComponent('is:pr is:merged author:Iitian001')}`;
export const allMergedUrl = `https://github.com/search?q=${encodeURIComponent(
  'is:pr is:merged author:Iitian001 -user:Iitian001',
)}&type=pullrequests`;

export const mergedCount = openSource.reduce((sum, { pulls }) => sum + pulls.length, 0);
