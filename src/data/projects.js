// Single source of truth for project data.
// Consumed by the home page (the first FEATURED_COUNT entries), ProjectsPage
// (the full list), ProjectDetailPage (case study) and the sitemap plugin in
// vite.config.js. Order is editorial: strongest first.
//
// An entry belongs here only if a stranger can check it: the source is public,
// or the product is live at a URL, or both.
//
// `width`/`height` are each image's real intrinsic pixel size. They give the
// browser an aspect ratio to reserve space with, so rows don't jump as images
// decode.
//
// `link` is the primary destination and `linkType` says which kind it is.
// Every field below `linkType` is OPTIONAL and rendered only when present:
//
//   repo        string    public source, when `link` is the live site.
//   license     string    as the repository's LICENSE states it.
//   sourceAvailable  true  when that licence is not an open-source one: the
//               code is public to read and run, but "open source" would
//               overstate it.
//   stack       string[]  technologies, as pills. Falls back to `tech`.
//   role        string    what you personally did.
//   year        string    "2026" or "2025–2026".
//   problem     string    what was wrong or missing before this existed.
//   approach    string    the decision you made, and why that one.
//   outcome     string    what changed as a result.
//   highlights  string[]  short factual bullets.
export const projects = [
  {
    id: 'jarvis',
    title: 'Jarvis',
    tech: 'Desktop AI agent / TypeScript',
    stack: ['TypeScript', 'Node.js', 'Computer use', 'On-device voice', 'Multi-agent'],
    role: 'Creator & maintainer',
    year: '2026',
    license: 'PolyForm Noncommercial',
    sourceAvailable: true,
    desc: 'A personal AI assistant that lives on your own Windows computer, talks with you, and does the work on your real screen: it moves the mouse, types, looks at the result and tells you how it went.',
    highlights: [
      'Controls the real desktop: opens programs, reads windows, clicks, types and checks the result',
      '"Hey Jarvis" wake word, with speech understood and spoken on the computer itself',
      'Builds whole Excel sheets, Word documents and PowerPoint decks in the real programs, paints in Microsoft Paint and builds scenes in Blender',
      'Runs up to 16 agents at once on one task, with a token budget and a stop button',
      'Bring your own AI: a ChatGPT account, any OpenAI-compatible provider, or a local model through Ollama or LM Studio',
      'Ships 40 ready-made skills; memory stays in one folder on your computer and you approve every line kept',
    ],
    image: '/projects/jarvis.webp',
    width: 1280,
    height: 720,
    link: 'https://github.com/Iitian001/own-jarvis',
    linkType: 'github',
  },
  {
    id: 'ui-artbloom',
    title: 'ui.artbloom',
    tech: 'Next.js / Component registry / CLI',
    stack: ['Next.js 16', 'TypeScript', 'React', 'shadcn-compatible registry', 'npm CLI', 'MCP'],
    role: 'Creator & maintainer',
    year: '2026',
    license: 'MIT',
    desc: 'The living library of interfaces: production-ready React templates and animations, browsable on the web and installable into your project with one command.',
    highlights: [
      'One Next.js app renders the catalogue and serves the registry API that the CLI reads',
      'Every item is a shadcn-compatible static payload, prerendered at build time, so there is no database',
      'Installs with `npx ui.artbloom add <name>`; binary assets stream to disk one at a time',
      'Also reachable by AI agents through an MCP endpoint',
      'Open to contributions, with CI running typecheck and build on every push',
    ],
    image: '/projects/ui-artbloom.webp',
    width: 1280,
    height: 800,
    link: 'https://ui.artbloom.tech',
    linkType: 'live',
    repo: 'https://github.com/Iitian001/ui-artbloom',
  },
  {
    id: 'design-craft',
    title: 'Design Craft',
    tech: 'Agent skill / Claude Code & Codex',
    stack: ['Agent skill', 'Claude Code', 'Codex', 'Python', 'Playwright'],
    role: 'Creator & maintainer',
    year: '2026',
    license: 'MIT',
    desc: 'An agent skill that makes Claude Code and Codex build frontends that look award-worthy and work properly: an art director\'s method on top of an engineer\'s quality floor.',
    highlights: [
      'An eight-step method: research current award winners, pitch two or three concepts, build only the one you pick',
      'A quality floor of every state, accessibility, honest copy and motion you can interrupt',
      'Checks its own work in a real browser at desktop size, phone size and with reduced motion',
      'Installs in one step for Claude Code or Codex',
    ],
    image: '/projects/design-craft.webp',
    width: 1280,
    height: 800,
    link: 'https://skill.shreyashmishra.in',
    linkType: 'live',
    repo: 'https://github.com/Iitian001/design-craft',
  },
  {
    id: 'keyframe-studio',
    title: 'Keyframe Studio',
    tech: 'Claude Code plugin / Creative skills',
    stack: ['Claude Code plugin', 'Node.js', 'FFmpeg', 'Remotion', 'Three.js'],
    role: 'Creator & maintainer',
    year: '2026',
    license: 'MIT',
    desc: 'Eleven direction-first creative skills for music, audio, motion, video, graphics, 3D and websites. Each one turns a short prompt into a point of view, makes the artifact, and reviews a real render before calling it done.',
    highlights: [
      'Eleven skills, from creative direction and music to video editing, motion, 3D and websites',
      'Offline music and sound synthesis that writes WAV, stems and MIDI without calling an AI music service',
      'A browser runner that captures screenshots across viewports and audits overflow, contrast and console errors',
      'Scripts use Node built-ins and FFmpeg only; no root npm dependencies',
      'This site was designed with its award-website skill',
    ],
    image: '/projects/keyframe-studio.webp',
    width: 1280,
    height: 800,
    link: 'https://github.com/Iitian001/fundamenta-skill',
    linkType: 'github',
  },
  {
    id: 'bloom-chat',
    title: 'Bloom Chat',
    tech: 'Next.js / TypeScript / Claude API',
    stack: ['Next.js', 'TypeScript', 'Claude API', 'SQLite'],
    role: 'Solo build',
    desc: 'A self-hosted workbench for Claude — seven modes over one thread model, five models selectable alone or side by side, and an encrypted SQLite store that seals every row before it touches disk.',
    highlights: [
      'Seven modes built over a single thread model',
      'Five models, selectable alone or side by side',
      'Encrypted SQLite store that seals every row before it touches disk',
    ],
    image: '/projects/bloom-chat.webp',
    width: 1360,
    height: 860,
    link: 'https://chat.artbloom.tech',
    linkType: 'live',
  },
  {
    id: 'artbloom',
    title: 'ArtBloom',
    tech: 'AI image generation platform',
    stack: ['Generative AI', 'Image generation', 'Web app'],
    role: 'Founder & developer',
    desc: 'An AI image studio: describe the image in your head, steer it with a reference image, voice or fine controls, and share the result in a public gallery.',
    highlights: [
      'Bloom Image Studio: prompt, reference image, voice input and generation controls in one composer',
      'A public Explore gallery of what people have made',
      'Profiles, personas and Bloom Coins',
    ],
    image: '/projects/artbloom.webp',
    width: 1280,
    height: 800,
    link: 'https://www.artbloom.tech/',
    linkType: 'live',
  },
  {
    id: 'bloom-stock',
    title: 'Bloom Stock',
    tech: 'Python / Quant trading engine',
    stack: ['Python 3.11', 'Event-driven', 'WebSockets', 'PostgreSQL', 'Redis'],
    role: 'Solo build',
    year: '2026',
    desc: 'An event-driven intraday trading engine for the National Stock Exchange of India, built around risk management and strict state transitions. It runs in a paper-trading sandbox by default.',
    highlights: [
      'One pipeline from live ticks to candles, indicators, a market-regime model and a strategy router',
      'A risk engine sits between every signal and the broker',
      'Paper broker and ledger by default; built for research and education, not financial advice',
    ],
    image: '/projects/bloom-stock.webp',
    width: 1280,
    height: 800,
    link: 'https://github.com/Iitian001/Bloom_stock_',
    linkType: 'github',
  },
];

/** How many projects the home page shows before linking to the full list. */
export const FEATURED_COUNT = 4;

export const getProject = (id) => projects.find((p) => p.id === id);

/** Pills for the detail page: the `stack` array if present, else `tech` split up. */
export const stackOf = (project) =>
  project.stack ?? project.tech.split('/').map((part) => part.trim()).filter(Boolean);

/**
 * The public source for a project, whichever field holds it: `repo` when the
 * primary link is the live site, or the primary link itself when that is GitHub.
 */
export const sourceOf = (project) =>
  project.repo ?? (project.linkType === 'github' ? project.link : undefined);

/** The live site, when there is one. */
export const liveOf = (project) => (project.linkType === 'live' ? project.link : undefined);

/**
 * How to describe a project's public code, or undefined when there is none.
 * "Open source" is reserved for a licence that is one.
 */
export const sourceLabelOf = (project) => {
  if (!sourceOf(project)) return undefined;
  if (!project.license) return 'Public source';
  return `${project.sourceAvailable ? 'Source available' : 'Open source'} · ${project.license}`;
};
