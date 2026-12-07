export function resolveTheme(savedTheme, prefersLight = false) {
  if (savedTheme === 'dark' || savedTheme === 'light') return savedTheme;
  return prefersLight ? 'light' : 'dark';
}

export function readThemePreference() {
  try {
    const saved = window.localStorage.getItem('yomart-theme');
    return resolveTheme(saved, window.matchMedia?.('(prefers-color-scheme: light)')?.matches ?? false);
  } catch {
    return resolveTheme(null, window.matchMedia?.('(prefers-color-scheme: light)')?.matches ?? false);
  }
}

export function saveThemePreference(theme) {
  try { window.localStorage.setItem('yomart-theme', theme); } catch { /* Storage can be unavailable in private browsing. */ }
}
