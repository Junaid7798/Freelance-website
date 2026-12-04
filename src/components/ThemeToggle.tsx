'use client';

import { useSyncExternalStore, type ReactElement } from 'react';
import { Moon, Sun } from '@phosphor-icons/react';

type Theme = 'light' | 'dark';

const THEME_EVENT = 'flought-theme-change';

function subscribe(callback: () => void): () => void {
  window.addEventListener(THEME_EVENT, callback);
  window.addEventListener('storage', callback);
  return () => {
    window.removeEventListener(THEME_EVENT, callback);
    window.removeEventListener('storage', callback);
  };
}

function getSnapshot(): Theme {
  return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
}

function getServerSnapshot(): Theme {
  return 'light';
}

export function ThemeToggle(): ReactElement {
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  function toggleTheme() {
    const next: Theme = theme === 'light' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', next);
    try {
      window.localStorage.setItem('flought-theme', next);
    } catch {
      // Ignore storage errors in private browsing modes.
    }
    window.dispatchEvent(new Event(THEME_EVENT));
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} paper theme`}
      className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--rule)] text-[var(--text-secondary)] transition-colors duration-200 hover:border-[var(--rule-strong)] hover:text-[var(--text-primary)]"
    >
      {theme === 'dark' ? (
        <Sun size={15} weight="regular" aria-hidden="true" />
      ) : (
        <Moon size={15} weight="regular" aria-hidden="true" />
      )}
    </button>
  );
}
