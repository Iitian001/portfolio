import { useEffect, useRef, useState } from 'react';
import { Match } from './Match';
import { Rays } from './Rays';
import { site } from '../data/site';
import { useTheme } from '../hooks/useTheme';
import { motionEnabled } from '../lib/motion';

/** How long the match is drawn up the striker before it catches. Matches the
    mb-strike keyframes in matchbox.css. */
const STRIKE_MS = 340;

/**
 * The big matchbox in the hero, and the match beside it. Striking the match is
 * the site's dark mode: the lights go out and the flame lights the label.
 */
const HeroBox = () => {
  const { dark, toggle } = useTheme();
  const [striking, setStriking] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);

  const onClick = () => {
    if (striking) return;
    // Blowing it out is instant, and so is everything for reduced motion.
    if (dark || !motionEnabled) {
      toggle();
      return;
    }
    setStriking(true);
    timer.current = setTimeout(() => {
      setStriking(false);
      toggle();
    }, STRIKE_MS);
  };

  return (
    <div className="mb-hero-figure">
      <svg className="mb-hero-box" viewBox="0 -44 720 870" role="img" aria-label={`A matchbox with a printed portrait of ${site.fullName} on its label`}>
        <defs>
          <radialGradient id="mb-night" gradientUnits="userSpaceOnUse" cx="640" cy="250" r="640">
            <stop offset="0" stopColor="#ffb84a" stopOpacity=".25" />
            <stop offset=".35" stopColor="#061f22" stopOpacity="0" />
            <stop offset="1" stopColor="#061f22" stopOpacity=".55" />
          </radialGradient>
        </defs>

        <path className="mb-box-shadow" d="M40 800H500L570 756H720L640 826H70Z" />

        <g className="mb-hero-tray">
          <path fill="#17122b" d="M50 96L120 52H560L490 96Z" />
          {Array.from({ length: 13 }, (_, i) => (
            <g key={i} transform={`translate(${92 + i * 34} ${i % 2 ? 66 : 80})`}>
              <path fill="var(--wood)" d="M-6 -60H6V40H-6Z" />
              <path fill="var(--wood-shade)" d="M2 -60H6V40H2Z" />
              <ellipse className="mb-box-head" cy="-62" rx="12" ry="17" />
              <path fill="#fff" opacity=".4" d="M-6 -72C-8 -66 -8 -60 -6 -55C-3 -60 -3 -68 -6 -72Z" />
            </g>
          ))}
          <path fill="var(--tray)" d="M50 96H490V260H50Z" />
          <path fill="var(--tray-lip)" d="M490 96L560 52V216L490 260Z" />
        </g>

        {/* Sleeve: the striker side, then the label on the front. */}
        <path fill="#7c2417" d="M500 190L570 146V756L500 800Z" />
        <g transform="matrix(1 -.62857 0 1 500 190)">
          <path fill="#47201c" d="M12 22H58V588H12Z" />
          <path fill="url(#mb-striker)" d="M12 22H58V588H12Z" />
        </g>

        <g transform="translate(40 190)">
          <path fill="var(--yellow)" d="M0 0H460V610H0Z" />
          <path fill="none" stroke="#d93a26" strokeWidth="5" d="M11 11H449V599H11Z" />
          <text className="mb-hero-label-name" x="230" y="96" textAnchor="middle">{site.name}</text>
          <svg x="24" y="122" width="412" height="464" viewBox="24 122 412 464">
            <path fill="#d93a26" d="M24 122H436V586H24Z" />
            <g transform="translate(224 268)"><Rays count={22} radius={520} fill="#f0672c" /></g>
          </svg>
        </g>

        {/* Not clipped to the panel: hair and shoulder break the frame. */}
        <image href="/portrait.webp" x="44" y="282" width="456" height="479" preserveAspectRatio="xMidYMin slice" />

        <g transform="translate(40 190)">
          <path fill="#17122b" d="M24 502H436V586H24Z" />
          <text className="mb-hero-label-hi" x="230" y="545" textAnchor="middle" lang="hi">{site.nameHi}</text>
          <text className="mb-hero-label-small" x="230" y="573" textAnchor="middle">Full stack and AI. Made in India.</text>
        </g>

        <path className={dark ? 'mb-night-shade is-dark' : 'mb-night-shade'} fill="url(#mb-night)" d="M40 190L50 96L120 52H560L570 146V756L500 800H40Z" />
      </svg>

      <button
        type="button"
        className={striking ? 'mb-strike is-striking' : 'mb-strike'}
        onClick={onClick}
        aria-label={dark ? 'Blow out the match: light theme' : 'Strike the match: dark theme'}
      >
        <Match lit={dark} />
        <span className="mb-strike-note">{dark ? 'Blow it out' : 'Strike me'}</span>
      </button>
    </div>
  );
};

export default HeroBox;
