'use client';

import { useSyncExternalStore, type ReactElement } from 'react';
import { Moon, Sun } from '@phosphor-icons/react';

type Theme = 'dark' | 'light';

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
  return document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
}

function getServerSnapshot(): Theme {
  return 'dark';
}

export function ThemeToggle(): ReactElement {
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  function toggleTheme() {
    const next: Theme = theme === 'dark' ? 'light' : 'dark';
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
      aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
      className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] transition-colors duration-200 hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] active:scale-[0.97]"
    >
      {theme === 'light' ? (
        <Moon size={16} weight="regular" aria-hidden="true" />
      ) : (
        <Sun size={16} weight="regular" aria-hidden="true" />
      )}
    </button>
  );
}
