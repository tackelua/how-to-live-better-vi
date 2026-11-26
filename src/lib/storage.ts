export type ThemeMode = 'light' | 'sepia' | 'dark';
export type FontSizeMode = 'sm' | 'md' | 'lg';

export const THEME_KEY = 'htlb-theme-v1';
export const FONT_KEY = 'htlb-fontsize-v1';
export const PROGRESS_KEY = 'htlb-progress-v1';
export const SELFCHECK_KEY = 'htlb-selfcheck-v1';

export function getStoredProgress(): Record<string, boolean> {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function toggleEntryProgress(entryId: string): boolean {
  const map = getStoredProgress();
  const next = !map[entryId];
  if (next) map[entryId] = true;
  else delete map[entryId];
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(map));
  } catch {
    // ignore quota errors
  }
  return next;
}
