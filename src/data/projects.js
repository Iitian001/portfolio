// Single source of truth for project data.
// Read by the structured data and the tests; the page text lives in index.html.
//
// `link` is the main outside link, `source` the public repository when `link` is
// the live site, and `status` a plain line for work that is not public yet.
// Only link to things a stranger can open.
export const projects = [
  {
    id: 'artbloom',
    title: 'ArtBloom',
    kind: 'AI image studio',
    stack: ['AI', 'Image generation'],
    desc: 'An AI image studio. Describe the picture in your head, add a reference image or your voice, and publish what you make to a public wall.',
    highlights: [
      'Prompt with text, voice or a reference image',
      'Fine controls beside the prompt instead of a settings page',
      'A public wall of images made with ArtBloom',
    ],
    link: 'https://www.artbloom.tech/',
    linkType: 'live',
  },
  {
    id: 'ui-artbloom',
    title: 'ui.artbloom',
    kind: 'React template and animation library',
    stack: ['Next.js', 'React', 'TypeScript', 'npm CLI'],
    desc: 'An open-source library of React templates and animations. Every piece runs live in the browser, and one command copies its code into your project.',
    highlights: [
      '22 full-page templates and 42 animations, plus components and blocks',
      'Its own CLI on npm: npx ui.artbloom add <name>',
      'A shadcn-compatible registry, prerendered at build time with no database',
      'MIT licensed and open to contributions',
    ],
    link: 'https://ui.artbloom.tech',
    linkType: 'live',
    source: 'https://github.com/Iitian001/ui-artbloom',
  },
  {
    id: 'local-dive',
    title: 'Local Dive',
    kind: 'Desktop AI assistant for Windows',
    stack: ['Rust', 'Tauri', 'TypeScript', 'llama.cpp', 'Ollama'],
    desc: 'A Windows assistant that runs on your own PC. Ask for something and it marks where to click, or does it for you once you agree.',
    status: 'In development. The code is private for now.',
    highlights: [
      'Runs local models through llama.cpp or Ollama; an online model is optional and off by default',
      'Reads the controls of the window in front, and looks at a picture of it when they have no names',
      'Moving the mouse pauses it and pressing Esc twice stops it',
      'Deleting, sending, paying and installing always wait for your click',
    ],
  },
  {
    id: 'design-craft',
    title: 'Design Craft',
    kind: 'Skill for AI coding agents',
    stack: ['Agent skill', 'Claude Code', 'Codex', 'Python'],
    desc: 'An open-source skill that gives Claude Code and Codex an art director’s method, then makes them check the result in a real browser.',
    highlights: [
      'An eight-step method, from framing the brief to shipping',
      'Reference guides on concepts, motion, imagery and design systems',
      'A script that walks the finished page on desktop, on a phone and with reduced motion',
      'Installs with one command, MIT licensed',
    ],
    link: 'https://skill.shreyashmishra.in',
    linkType: 'live',
    source: 'https://github.com/Iitian001/design-craft',
  },
];

export const getProject = (id) => projects.find((p) => p.id === id);
