import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { flushSync } from 'react-dom';

export type Theme = 'light' | 'dark';

const STORAGE_KEY = 'uninotes-theme';

interface ViewTransitionLike {
  finished: Promise<void>;
}

type DocumentWithViewTransition = Document & {
  startViewTransition?: (updateCallback: () => void) => ViewTransitionLike;
};

interface ThemeContextValue {
  theme: Theme;
  isDark: boolean;
  setTheme: (next: Theme) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function readInitialTheme(): Theme {
  if (typeof window === 'undefined') {
    return 'light';
  }
  try {
    return window.localStorage.getItem(STORAGE_KEY) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

function applyThemeToDom(theme: Theme) {
  document.documentElement.classList.toggle('dark', theme === 'dark');
  try {
    window.localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(readInitialTheme);
  const isTransitioningRef = useRef(false);
  const fallbackTimerRef = useRef<number | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  useEffect(() => {
    return () => {
      if (fallbackTimerRef.current !== null) {
        window.clearTimeout(fallbackTimerRef.current);
      }
      document.documentElement.removeAttribute('data-theme-transition');
      document.documentElement.classList.remove('theme-fallback-transition');
    };
  }, []);

  const commitTheme = useCallback((next: Theme) => {
    applyThemeToDom(next);
    flushSync(() => {
      setThemeState(next);
    });
  }, []);

  const setTheme = useCallback(
    (next: Theme) => {
      if (next === theme || isTransitioningRef.current) {
        return;
      }

      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (prefersReducedMotion) {
        commitTheme(next);
        return;
      }

      const doc = document as DocumentWithViewTransition;
      if (typeof doc.startViewTransition === 'function') {
        const direction = next === 'dark' ? 'to-dark' : 'to-light';
        isTransitioningRef.current = true;
        document.documentElement.setAttribute('data-theme-transition', direction);

        try {
          const transition = doc.startViewTransition(() => {
            commitTheme(next);
          });

          transition.finished.finally(() => {
            document.documentElement.removeAttribute('data-theme-transition');
            isTransitioningRef.current = false;
          });
        } catch {
          document.documentElement.removeAttribute('data-theme-transition');
          isTransitioningRef.current = false;
          commitTheme(next);
        }
        return;
      }

      // Graceful fallback for browsers without View Transitions API
      if (fallbackTimerRef.current !== null) {
        window.clearTimeout(fallbackTimerRef.current);
      }
      document.documentElement.classList.add('theme-fallback-transition');
      commitTheme(next);
      fallbackTimerRef.current = window.setTimeout(() => {
        document.documentElement.classList.remove('theme-fallback-transition');
        fallbackTimerRef.current = null;
      }, 260);
    },
    [theme, commitTheme],
  );

  const toggleTheme = useCallback(() => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  }, [theme, setTheme]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme,
      isDark: theme === 'dark',
      setTheme,
      toggleTheme,
    }),
    [theme, setTheme, toggleTheme],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return ctx;
}
