// Every pull request of mine that was merged into AutoGPT and TurboLLM.
//
// This file is the whole record: the home page renders it as a ledger, and
// /open-source renders it with the details. Each entry is written from the pull
// request itself. `summary` says what was wrong and what changed; `details` are
// the specifics worth reading. Nothing here is an estimate. Where a number
// appears, it is the one reported in the pull request.
//
// `mergedAt` is the UTC date GitHub recorded the merge. Entries are kept newest
// first within each project; `mergedPulls()` re-sorts across projects.
//
// `issue` is the issue the pull request closed, implemented or referred to, in
// the same repository.

export const upstreams = [
  {
    id: 'autogpt',
    name: 'AutoGPT',
    repo: 'Significant-Gravitas/AutoGPT',
    about: 'The open-source platform for building, running and sharing AI agents.',
    // As shown on GitHub in January 2027.
    stars: '188.9k',
    language: 'Python · TypeScript',
  },
  {
    id: 'turbollm',
    name: 'TurboLLM',
    repo: 'mohitsoni48/TurboLLM',
    about:
      'An open-source AI workspace (chat, a coding agent, custom agents and scheduled routines) that runs entirely on your own local models.',
    stars: '310',
    language: 'TypeScript',
  },
];

export const pulls = [
  // ── AutoGPT ──
  {
    upstream: 'autogpt',
    number: 17809,
    title: 'Clear archive errors for skill uploads and spreadsheet reads',
    mergedAt: '2026-12-30',
    type: 'fix',
    area: 'Backend',
    issue: 17794,
    summary:
      'Uploading a skill as a zip that was cut short or damaged answered with raw library text and no next step. The errors now say what is wrong with the file and what to do about it.',
    details: [
      'A truncated upload used to read "File is not a zip file"; it now asks you to zip the folder again and upload it',
      'A damaged member no longer leaks the decompressor\'s "invalid block type" message',
      'A spreadsheet with unsupported compression is no longer told to "zip it again", which made no sense for a spreadsheet',
    ],
  },
  {
    upstream: 'autogpt',
    number: 17263,
    title: 'Accept sub_autopilot_session_id in get_sub_session_result',
    mergedAt: '2026-12-24',
    type: 'fix',
    area: 'Backend',
    issue: 17260,
    summary:
      'The tool told the model that `sub_autopilot_session_id` was accepted, and `run_sub_session` returned the id under that name, but the code only read `sub_session_id`. A poll that copied the returned field back failed with "sub_session_id is required" and never reached the sub-session.',
    details: [
      'The alias is now an explicit parameter instead of falling into `**kwargs`',
      '`sub_session_id` wins when both are given; a null or blank one falls back to the alias',
      'The chosen id goes through the same owner, organization and team checks as before',
    ],
  },
  {
    upstream: 'autogpt',
    number: 16573,
    title: 'Yield FileReadBlock rows as separate delimiter chunks',
    mergedAt: '2026-12-24',
    type: 'fix',
    area: 'Blocks',
    summary:
      '`FileReadBlock` promises individual chunks when a delimiter is set, but it joined the selected rows before chunking, so `one\\ntwo\\nthree` came out as a single output. Each row is now its own output.',
    details: [
      '`size_limit` applies within each row instead of across row boundaries',
      'A trailing delimiter, such as a final newline, ends the last row without adding an empty one',
      'Capped at 10,000 outputs, since every later step runs once per output; a larger file is refused up front with a message that says how to narrow it',
      'The cap is documented in the platform rate-limit docs',
    ],
  },
  {
    upstream: 'autogpt',
    number: 16881,
    title: 'Keep the live Marketplace version when an older one is rejected',
    mergedAt: '2026-11-20',
    type: 'fix',
    area: 'Backend',
    issue: 16872,
    summary:
      'Rejecting an older approved Marketplace version could downgrade the live listing, and rejecting the live one picked whichever approved row the database returned first. With v11 live, rejecting v2 moved the public page to v1.',
    details: [
      'Rejecting an older version now leaves the live version alone',
      'Rejecting the live version selects the highest version that still meets the installation rules',
      'A listing with no public fallback is left unlisted instead of promoting a hidden sub-workflow',
      'The verdict and the listing change are recorded in one transaction',
    ],
  },
  {
    upstream: 'autogpt',
    number: 16572,
    title: 'Group Parallel Search MCP with the native Parallel provider',
    mergedAt: '2026-11-17',
    type: 'fix',
    area: 'Integrations',
    issue: 16309,
    summary:
      'The `mcp_parallel` catalog entry had no explicit link to the native `parallel` provider, unlike every other entry whose service also ships blocks. It was grouped correctly only by a naming fallback, and a rename would have split it from the Parallel API key.',
    details: [
      'Sets the provider link explicitly, keeping the server URL and authentication settings',
      'Adds a regression test that the catalog entry, the native provider and a saved MCP credential all resolve to the same service identity',
    ],
  },
  {
    upstream: 'autogpt',
    number: 13666,
    title: 'Add "Most Recently Ran" sorting to the Library',
    mergedAt: '2026-07-23',
    type: 'feature',
    area: 'Frontend · Backend',
    issue: 9860,
    summary:
      'The Library could only be sorted by creation or last-modified date, so an agent you had just run could be buried far down the list. A new "Last Run" option orders agents by their most recent execution.',
    details: [
      'Adds a nullable `lastRunAt` column on `LibraryAgent`, with its migration',
      'Creating a graph execution stamps it, best-effort: a failure is logged and never blocks the run',
      'Exposed through the Library API and the sort menu',
    ],
  },

  // ── TurboLLM ──
  {
    upstream: 'turbollm',
    number: 391,
    title: 'Add an experimental moshi.cpp engine for recorded PersonaPlex turns',
    mergedAt: '2026-12-17',
    type: 'feature',
    area: 'Engines · Voice',
    issue: 369,
    summary:
      'Adds recorded voice turns with PersonaPlex. An experimental engine card builds moshi.cpp from pinned source; "Send as audio" then saves the spoken reply and its transcript in the chat.',
    details: [
      'A supervisor runs one-shot workers; the recording and the reply travel over stdin and stdout, so no turn data is written to disk',
      'A worker whose supervisor is killed exits when stdin closes',
      'The model gets a fixed persona of at most 200 bytes, never the chat transcript',
      'Recordings over 30 seconds are refused with a clear message',
    ],
  },
  {
    upstream: 'turbollm',
    number: 378,
    title: 'Add 1Cat-vLLM support',
    mergedAt: '2026-12-17',
    type: 'feature',
    area: 'Engines',
    issue: 346,
    summary:
      'The engine catalog now offers 1Cat-vLLM, the vLLM fork for NVIDIA Tesla V100 cards, on Linux x86-64 with CUDA, alongside stock vLLM.',
    details: [
      'Installs a checksum-pinned release wheel into its own environment and runs it with the existing vLLM launcher',
      'Stock vLLM and the fork have separate catalog cards, install actions and registrations',
      'The fork is version-pinned and skipped by the update check; its card says how to move to a newer pin',
      'Deleting an engine removes that engine\'s own folder, so removing one never touches the other',
    ],
  },
  {
    upstream: 'turbollm',
    number: 371,
    title: 'Add an experimental Strata engine',
    mergedAt: '2026-12-17',
    type: 'feature',
    area: 'Engines',
    issue: 368,
    summary:
      'Adds Strata as an experimental engine, pinned to one release, so a GGUF model that only Strata can load installs, loads, chats and stops like any other engine.',
    details: [
      'Every download is checked against a pinned SHA-256 before it is installed',
      'Installs through Strata\'s own signed-package installer; no install script is piped to a shell',
      'The engine does not update itself at load time',
    ],
  },
  {
    upstream: 'turbollm',
    number: 337,
    title: 'Fork a chat or Code session from a message into a new one',
    mergedAt: '2026-11-23',
    type: 'feature',
    area: 'Chat · Code · API',
    issue: 323,
    summary:
      'Regenerate, edit-and-resend and revert all work inside one conversation. A fork keeps both paths: a new chat or Code session with the original\'s settings and its history up to a message, while the original is left unchanged.',
    details: [
      '"Fork from here" on every chat message; "Fork from before this message" beside Revert in Code',
      'Two new endpoints: `POST /api/v1/conversations/:id/fork` and `POST /api/v1/code/sessions/:id/fork`',
      'The copy happens in one database transaction, so a failed fork leaves nothing half-made',
    ],
  },
  {
    upstream: 'turbollm',
    number: 336,
    title: 'Size the in-app build\'s job count to free memory and CPUs',
    mergedAt: '2026-11-23',
    type: 'fix',
    area: 'Engines · Build',
    issue: 330,
    summary:
      'The one-click engine build compiled with an unbounded `-j`. llama.cpp\'s CUDA units take several gigabytes each, so on a machine with less memory than that the OOM killer took compilers mid-build and the build appeared to hang, as reported on WSL2.',
    details: [
      'A new pure function picks as many jobs as both free memory and CPU count allow, and at least one',
      'Budgets 6 GB per job for a CUDA build',
      'The same failure had already been worked around twice elsewhere in the repo, each time with a hard-coded cap',
    ],
  },
  {
    upstream: 'turbollm',
    number: 321,
    title: 'Take a chat\'s replayed reply in linear time',
    mergedAt: '2026-11-17',
    type: 'performance',
    area: 'Web',
    summary:
      'Opening a chat whose reply was still running replayed up to 6,000 kept frames in one burst, and the tokens-per-second window copied every earlier frame for each new one. The cost was quadratic, which is why the UI took a while to come back after a long reply.',
    details: [
      'Replaying 6,000 frames: 349 ms before, 3.2 ms after',
      'Replaying 12,000 frames: 1,584 ms before, 10 ms after',
      'The window now grows in place and drops only its expired head',
    ],
  },
  {
    upstream: 'turbollm',
    number: 310,
    title: 'Add a right-click menu to the desktop window',
    mergedAt: '2026-11-14',
    type: 'fix',
    area: 'Desktop',
    issue: 302,
    summary:
      'In the desktop app, right-click did nothing anywhere, text fields included, so paste was keyboard-only. An Electron window shows no context menu of its own, and the app had never built one.',
    details: [
      'Text fields get spelling suggestions, Undo, Redo, Cut, Copy, Paste and Select All, each enabled only when it applies',
      'Selected text gets Copy; links get Copy Link',
      'Uses the operating system\'s own labels and shortcuts',
      'The menu logic is Electron-free, so it is covered by plain Node tests',
    ],
  },
];

const byId = Object.fromEntries(upstreams.map((upstream) => [upstream.id, upstream]));

export const getUpstream = (id) => byId[id];

export const upstreamUrl = (upstream) => `https://github.com/${upstream.repo}`;

export const pullUrl = (pull) => `${upstreamUrl(byId[pull.upstream])}/pull/${pull.number}`;

export const issueUrl = (pull) =>
  pull.issue ? `${upstreamUrl(byId[pull.upstream])}/issues/${pull.issue}` : undefined;

/** GitHub's own list of my merged pull requests in one project: the proof. */
export const mergedListUrl = (upstream) =>
  `${upstreamUrl(upstream)}/pulls?q=${encodeURIComponent('is:pr is:merged author:Iitian001')}`;

export const pullsFor = (upstreamId) => pulls.filter((pull) => pull.upstream === upstreamId);

/** Every merged pull request, newest first. ISO dates sort as strings. */
export const mergedPulls = () =>
  [...pulls].sort((a, b) => b.mergedAt.localeCompare(a.mergedAt) || b.number - a.number);

export const TYPE_LABEL = { feature: 'Feature', fix: 'Fix', performance: 'Performance' };

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** '2026-12-30' → '30 Dec 2026'. Parsed by hand so no time zone can shift the day. */
export const formatMerged = (iso) => {
  const [year, month, day] = iso.split('-').map(Number);
  return `${day} ${MONTHS[month - 1]} ${year}`;
};
