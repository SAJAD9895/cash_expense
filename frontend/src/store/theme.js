import { create } from 'zustand';

const KEY = 'ff_theme';

function applyTheme(t) {
  const root = document.documentElement;
  if (t === 'dark') root.classList.add('dark');
  else root.classList.remove('dark');
}

const initial = (() => {
  try {
    const stored = localStorage.getItem(KEY);
    if (stored) return stored;
  } catch {}
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
})();
applyTheme(initial);

export const useTheme = create((set) => ({
  theme: initial,
  setTheme(t) {
    localStorage.setItem(KEY, t);
    applyTheme(t);
    set({ theme: t });
  },
  toggle() {
    const next = (this?.theme || initial) === 'dark' ? 'light' : 'dark';
    localStorage.setItem(KEY, next);
    applyTheme(next);
    set({ theme: next });
  },
}));
