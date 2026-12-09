export type Theme = 'dark' | 'light'

export const THEME_KEY = 'ctxa-theme'

// index.html and studio/index.html set the initial theme inline before first paint (saved choice, else system).

export function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme
  try {
    localStorage.setItem(THEME_KEY, theme)
  } catch {}
  dispatchEvent(new CustomEvent('themechange', { detail: theme }))
}
