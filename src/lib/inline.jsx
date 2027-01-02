/**
 * Renders `backticked` spans in a plain string as <code>.
 *
 * The open-source records quote identifiers, and keeping them as strings in the
 * data file (rather than JSX) is what lets the same text feed the page, the
 * tests and anything else that wants to read it.
 */
export const inline = (text) =>
  text.split('`').map((part, i) => (i % 2 ? <code key={i}>{part}</code> : part));

export default inline;
