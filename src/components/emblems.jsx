/* oxlint-disable react/only-export-components -- one lookup table is the point of this file */
// The drawing on each project's matchbox. Every emblem is drawn around the
// origin and stays inside a radius of about 95 units. Printed like a cheap label:
// flat inks, one dark line colour, no gradients.
const INK = '#17122b';
const line = { stroke: INK, strokeWidth: 5, strokeLinejoin: 'round', strokeLinecap: 'round' };

const PETAL = 'M0 14C-30 -12 -26 -62 0 -92C26 -62 30 -12 0 14Z';

/** ArtBloom: a paintbrush whose bristles are a lotus. */
const Lotus = () => (
  <g>
    <g transform="translate(0 6)">
      {[-84, 84, -56, 56, -28, 28, 0].map((angle, i) => (
        <path
          key={angle}
          d={PETAL}
          transform={`rotate(${angle})`}
          fill={['#ffffff', '#ffffff', '#ffb81c', '#ffb81c', '#d93a26', '#d93a26', '#ffffff'][i]}
          {...line}
        />
      ))}
      <path d="M0 -62V-20M-9 -44V-16M9 -44V-16" fill="none" {...line} strokeWidth={4} stroke="#d93a26" />
    </g>
    <path d="M-20 14H20L15 44H-15Z" fill="#c9d3d8" {...line} />
    <path d="M-17 27H17" fill="none" {...line} strokeWidth={4} />
    <path d="M-13 44H13L6 96H-6Z" fill="#0f8b86" {...line} />
  </g>
);

/** ui.artbloom: a peacock with interface windows for tail feathers. */
const Peacock = () => (
  <g transform="translate(0 34)">
    {[-80, 80, -60, 60, -40, 40, -20, 20, 0].map((angle, i) => (
      <g key={angle} transform={`rotate(${angle})`}>
        <path d="M0 0V-84" fill="none" {...line} strokeWidth={6} stroke="#0f6d4e" />
        <rect x="-18" y="-122" width="36" height="50" rx="7" fill={i % 4 < 2 ? '#14a08f' : '#ffffff'} {...line} strokeWidth={4} />
        <path d="M-18 -109H18" {...line} strokeWidth={4} />
        <circle cy="-91" r="8.5" fill="#d93a26" />
        <circle cy="-91" r="3.5" fill="#ffb81c" />
      </g>
    ))}
    <path d="M-13 -46C-13 -66 13 -66 13 -46C13 -30 34 -14 34 16C34 44 18 58 0 58C-18 58 -34 44 -34 16C-34 -14 -13 -30 -13 -46Z" fill="#2b3f9e" {...line} />
    <path d="M-20 18C-10 30 10 30 20 18M-14 34C-6 42 6 42 14 34" fill="none" {...line} strokeWidth={4} stroke="#ffb81c" />
    <path d="M0 -62V-80M-6 -61L-14 -76M6 -61L14 -76" {...line} strokeWidth={4} />
    <circle cy="-83" r="5" fill="#ffb81c" /><circle cx="-16" cy="-79" r="5" fill="#ffb81c" /><circle cx="16" cy="-79" r="5" fill="#ffb81c" />
    <circle cx="-6" cy="-48" r="4" fill="#fff" /><circle cx="6" cy="-48" r="4" fill="#fff" />
    <path d="M-5 -40H5L0 -29Z" fill="#ffb81c" {...line} strokeWidth={3} />
  </g>
);

/** Local Dive: a brass diving helmet with a cursor behind the glass. */
const Diver = () => (
  <g>
    <path d="M58 -30C92 -44 98 -78 84 -108" fill="none" {...line} strokeWidth={14} />
    <path d="M58 -30C92 -44 98 -78 84 -108" fill="none" {...line} strokeWidth={6} stroke="#d93a26" />
    <path d="M-66 52H66L86 96H-86Z" fill="#d98a14" {...line} />
    <circle cx="-56" cy="76" r="5" fill={INK} /><circle cx="-19" cy="76" r="5" fill={INK} />
    <circle cx="19" cy="76" r="5" fill={INK} /><circle cx="56" cy="76" r="5" fill={INK} />
    <path d="M-20 -82H20V-64H-20Z" fill="#d98a14" {...line} />
    <circle cy="-6" r="66" fill="#ffb81c" {...line} />
    <path d="M36 -61A66 66 0 0 1 36 49A84 84 0 0 0 36 -61Z" fill="#d98a14" />
    <rect x="-79" y="-24" width="20" height="36" rx="6" fill="#d98a14" {...line} />
    <rect x="59" y="-24" width="20" height="36" rx="6" fill="#d98a14" {...line} />
    <circle cy="-4" r="43" fill="#d98a14" {...line} />
    <circle cy="-4" r="32" fill="#0b3b52" {...line} />
    <path d="M-12 -25L18 1L4 3L12 19L4 23L-4 7L-12 16Z" fill="#fff" {...line} strokeWidth={3.5} />
    {[0, 60, 120, 180, 240, 300].map((a) => (
      <circle key={a} cx="0" cy="-37.5" r="3.4" fill={INK} transform={`translate(0 -4) rotate(${a})`} />
    ))}
    <circle cx="-88" cy="-54" r="9" fill="none" {...line} stroke="#fff" />
    <circle cx="-72" cy="-86" r="6" fill="none" {...line} stroke="#fff" strokeWidth={4} />
  </g>
);

/** Design Craft: a decorated elephant holding a pencil. */
const Elephant = () => (
  <g transform="translate(-4 2)">
    <path d="M-34 -52C-72 -88 -116 -58 -108 -10C-103 26 -72 46 -44 26Z" fill="#8e9cc9" {...line} />
    <path d="M34 -52C72 -88 116 -58 108 -10C103 26 72 46 44 26Z" fill="#8e9cc9" {...line} />
    <path d="M-50 -42C-72 -60 -94 -42 -91 -12C-88 10 -70 22 -52 12Z" fill="#f28cae" />
    <path d="M50 -42C72 -60 94 -42 91 -12C88 10 70 22 52 12Z" fill="#f28cae" />
    <path d="M-28 34C-34 62 -50 70 -60 66C-46 58 -42 44 -44 28Z" fill="#fff" {...line} />
    <path d="M28 34C34 62 50 70 60 66C46 58 42 44 44 28Z" fill="#fff" {...line} />
    <path
      d="M-48 -34C-48 -78 -22 -92 0 -92C22 -92 48 -78 48 -34C48 0 36 22 24 34C22 54 24 66 34 68C44 70 50 62 48 50L68 46C74 74 56 96 32 94C4 92 -8 74 -14 38C-32 24 -48 2 -48 -34Z"
      fill="#aab6dc" {...line}
    />
    <path d="M-10 44L14 38M-4 60L15 52M6 74L20 62" fill="none" {...line} strokeWidth={4} />
    <path d="M0 -92C16 -78 22 -62 18 -46L0 -18L-18 -46C-22 -62 -16 -78 0 -92Z" fill="#ffb81c" {...line} />
    <circle cy="-56" r="9" fill="#0f8b86" {...line} strokeWidth={4} />
    <circle cx="-28" cy="-16" r="6" fill={INK} /><circle cx="28" cy="-16" r="6" fill={INK} />
    <path d="M-38 -28C-34 -34 -26 -34 -21 -29M38 -28C34 -34 26 -34 21 -29" fill="none" {...line} strokeWidth={4} />
    <g transform="translate(60 44) rotate(24)">
      <path d="M-9 -58H9V40H-9Z" fill="#ffb81c" {...line} />
      <path d="M-9 -58L0 -82L9 -58Z" fill="#ffe2b0" {...line} />
      <path d="M-3.500 -72L0 -82L3.500 -72Z" fill={INK} />
      <path d="M-9 28H9V42H-9Z" fill="#f28cae" {...line} />
    </g>
  </g>
);

export const emblems = { lotus: Lotus, peacock: Peacock, diver: Diver, elephant: Elephant };
