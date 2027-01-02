import Reveal from './Reveal';

/**
 * Section heading: a small index, the title, and an optional line of context.
 *
 * The index is decoration for sighted readers, so it is hidden from assistive
 * technology, which would otherwise announce "zero two" before every heading.
 */
const SectionTitle = ({ index, lede, children, ...rest }) => (
  <Reveal as="header" className="sketch-section-head" {...rest}>
    {index && <span className="sketch-section-index" aria-hidden="true">{index}</span>}
    <h2 className="sketch-section-title">{children}</h2>
    {lede && <p className="sketch-section-lede">{lede}</p>}
  </Reveal>
);

export default SectionTitle;
