import { Match } from './Match';
import { useTheme } from '../hooks/useTheme';

/**
 * Light/dark switch, drawn as a match: lit at night, unlit by day.
 *
 * The theme itself is already correct before this mounts — an inline script in
 * index.html applies the stored choice before the first paint, and the CSS
 * follows the OS on its own when there is none.
 */
const ThemeToggle = () => {
  const { dark, toggle } = useTheme();

  return (
    <button
      type="button"
      className="mb-theme-btn"
      onClick={toggle}
      // The control is a switch between two states, so the label has to say
      // which one it moves to; "Theme" alone tells a screen reader nothing.
      aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
      title={dark ? 'Blow out the match' : 'Strike the match'}
    >
      <Match lit={dark} stick={62} />
    </button>
  );
};

export default ThemeToggle;
