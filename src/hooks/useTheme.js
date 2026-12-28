import { useCallback, useEffect, useState } from 'react';
import { THEME_EVENT, activeTheme, toggleTheme, watchSystemTheme } from '../lib/theme';

/** The theme on screen now, and a way to flip it. Any number of components can
    use this at once: a toggle in one is seen by all of them. */
export const useTheme = () => {
  const [theme, setTheme] = useState(activeTheme);

  useEffect(() => {
    const sync = () => setTheme(activeTheme());
    window.addEventListener(THEME_EVENT, sync);
    const unwatch = watchSystemTheme(setTheme);
    return () => {
      window.removeEventListener(THEME_EVENT, sync);
      unwatch();
    };
  }, []);

  return { dark: theme === 'dark', toggle: useCallback(() => setTheme(toggleTheme()), []) };
};

export default useTheme;
