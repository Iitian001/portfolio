import { Rays } from './Rays';
import { emblems } from './emblems';

/**
 * A project as a matchbox lying on its side: printed label on top, striker strip
 * along the front edge, and a drawer that slides out when its link is hovered.
 *
 * Purely a picture. The project's name is real text next to it, so the whole
 * drawing is hidden from assistive technology.
 */
const ProjectBox = ({ project }) => {
  const Emblem = emblems[project.emblem];

  return (
    <svg className={`mb-box mb-label--${project.label}`} viewBox="0 0 500 316" aria-hidden="true" focusable="false">
      <path className="mb-box-shadow" d="M16 300H500L486 316H4Z" />
      <g className="mb-box-tray">
        <path fill="var(--tray)" d="M320 16H458V284H320Z" />
        {Array.from({ length: 11 }, (_, i) => (
          <g key={i} transform={`translate(0 ${31 + i * 22})`}>
            <path fill="var(--wood)" d="M320 -6H436V6H320Z" />
            <path fill="var(--wood-shade)" d="M320 2H436V6H320Z" />
            <ellipse className="mb-box-head" cx="438" rx="13" ry="9.500" />
          </g>
        ))}
        <path fill="var(--tray-lip)" d="M452 12H464V288H452Z" />
      </g>
      <path className="mb-box-side" d="M0 268H446V302H0Z" />
      <path fill="url(#mb-striker)" d="M8 274H438V296H8Z" />
      <path className="mb-label-bg" d="M0 0H446V270H0Z" />
      <svg x="16" y="16" width="414" height="238" viewBox="0 0 414 238">
        <path className="mb-label-panel" d="M0 0H414V238H0Z" />
        <g transform="translate(207 98)">
          <g className="mb-label-rays"><Rays count={18} radius={300} fill="currentColor" /></g>
          <g transform="scale(.94)"><Emblem /></g>
        </g>
        <path className="mb-label-banner" d="M0 178H414V238H0Z" />
        <text className="mb-label-title" x="207" y="223" textAnchor="middle">{project.title}</text>
      </svg>
      <path className="mb-label-rule" d="M9 9H437V261H9Z" />
    </svg>
  );
};

/** The striker's dot pattern, shared by every box on a page. Rendered once by
    PageShell: an id used from many SVGs only has to exist once. */
export const StrikerPattern = () => (
  <svg width="0" height="0" className="mb-defs" aria-hidden="true" focusable="false">
    <defs>
      <pattern id="mb-striker" width="8" height="8" patternUnits="userSpaceOnUse">
        <circle cx="2" cy="2" r="1.700" fill="#a8604a" />
        <circle cx="6" cy="6" r="1.700" fill="#a8604a" />
      </pattern>
    </defs>
  </svg>
);

export default ProjectBox;
