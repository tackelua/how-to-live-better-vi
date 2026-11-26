export type ThemeMode = 'light' | 'sepia' | 'dark';
export type FontSizeMode = 'sm' | 'md' | 'lg';

export const THEME_KEY = 'htlb-theme-v1';
export const FONT_KEY = 'htlb-fontsize-v1';
export const PROGRESS_KEY = 'htlb-progress-v1';
export const BOOKMARKS_KEY = 'htlb-bookmarks-v1';
export const LAST_READ_KEY = 'htlb-lastread-v1';
export const ESSAY_CHECKS_KEY = 'htlb-essay-checks-v1';
export const SELFCHECK_KEY = 'htlb-selfcheck-v1';

export interface LastReadState {
  type: 'chapter' | 'essay';
  slug: string;
  title: string;
  chapterNum?: number;
  entryId?: string;
  entryTitle?: string;
  updatedAt: number;
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    window.dispatchEvent(new CustomEvent('htlb:storage-updated', { detail: { key } }));
  } catch {
    // ignore quota errors
  }
}

export function getStoredProgress(): Record<string, boolean> {
  return readJson<Record<string, boolean>>(PROGRESS_KEY, {});
}

export function toggleEntryProgress(entryId: string, forceState?: boolean): boolean {
  const map = getStoredProgress();
  const next = forceState !== undefined ? forceState : !map[entryId];
  if (next) map[entryId] = true;
  else delete map[entryId];
  writeJson(PROGRESS_KEY, map);
  return next;
}

export function getStoredBookmarks(): Record<string, number> {
  return readJson<Record<string, number>>(BOOKMARKS_KEY, {});
}

export function toggleBookmark(entryId: string, forceState?: boolean): boolean {
  const map = getStoredBookmarks();
  const next = forceState !== undefined ? forceState : !map[entryId];
  if (next) map[entryId] = Date.now();
  else delete map[entryId];
  writeJson(BOOKMARKS_KEY, map);
  return next;
}

export function getLastRead(): LastReadState | null {
  return readJson<LastReadState | null>(LAST_READ_KEY, null);
}

export function setLastRead(state: Omit<LastReadState, 'updatedAt'>): void {
  writeJson(LAST_READ_KEY, { ...state, updatedAt: Date.now() });
}

export function clearLastRead(): void {
  try {
    localStorage.removeItem(LAST_READ_KEY);
    window.dispatchEvent(new CustomEvent('htlb:storage-updated', { detail: { key: LAST_READ_KEY } }));
  } catch {}
}

export function getEssayChecks(slug?: string): Record<string, boolean> | Record<string, Record<string, boolean>> {
  const all = readJson<Record<string, Record<string, boolean>>>(ESSAY_CHECKS_KEY, {});
  if (slug !== undefined) return all[slug] || {};
  return all;
}

export function toggleEssayCheck(slug: string, stepIdx: number | string): boolean {
  const all = readJson<Record<string, Record<string, boolean>>>(ESSAY_CHECKS_KEY, {});
  const cur = all[slug] || {};
  const k = String(stepIdx);
  const next = !cur[k];
  if (next) cur[k] = true;
  else delete cur[k];
  all[slug] = cur;
  writeJson(ESSAY_CHECKS_KEY, all);
  return next;
}

export function resetEssayChecks(slug: string): void {
  const all = readJson<Record<string, Record<string, boolean>>>(ESSAY_CHECKS_KEY, {});
  delete all[slug];
  writeJson(ESSAY_CHECKS_KEY, all);
}

export function exportAllUserData(): string {
  return JSON.stringify(
    {
      version: 1,
      exportedAt: new Date().toISOString(),
      progress: getStoredProgress(),
      bookmarks: getStoredBookmarks(),
      lastRead: getLastRead(),
      essayChecks: readJson(ESSAY_CHECKS_KEY, {}),
      selfcheck: readJson(SELFCHECK_KEY, {}),
    },
    null,
    2
  );
}

export function importAllUserData(jsonStr: string): boolean {
  try {
    const data = JSON.parse(jsonStr);
    if (!data || typeof data !== 'object') return false;
    if (data.progress && typeof data.progress === 'object') writeJson(PROGRESS_KEY, data.progress);
    if (data.bookmarks && typeof data.bookmarks === 'object') writeJson(BOOKMARKS_KEY, data.bookmarks);
    if (data.lastRead && typeof data.lastRead === 'object') writeJson(LAST_READ_KEY, data.lastRead);
    if (data.essayChecks && typeof data.essayChecks === 'object') writeJson(ESSAY_CHECKS_KEY, data.essayChecks);
    if (data.selfcheck && typeof data.selfcheck === 'object') writeJson(SELFCHECK_KEY, data.selfcheck);
    return true;
  } catch {
    return false;
  }
}

let toastTimer: number | undefined;

export function showToast(message: string): void {
  const el = document.getElementById('htlb-toast');
  if (!el) return;
  el.textContent = message;
  el.setAttribute('data-open', 'true');
  el.hidden = false;
  if (toastTimer) window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    el.setAttribute('data-open', 'false');
    el.hidden = true;
  }, 2200);
}
