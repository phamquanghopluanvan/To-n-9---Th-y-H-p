import React from 'react';

const RETRY_DELAYS_MS = [350, 900];
const RELOAD_STORAGE_KEY = 'toan9_chunk_reload_at';
const RELOAD_COOLDOWN_MS = 15000;

export function isDynamicImportError(err: unknown): boolean {
  const msg =
    err instanceof Error ? `${err.name}: ${err.message}` : String(err || '');
  const lower = msg.toLowerCase();
  return (
    lower.includes('failed to fetch dynamically imported module') ||
    lower.includes('importing a module script failed') ||
    lower.includes('error loading dynamically imported module') ||
    lower.includes('loading chunk') ||
    lower.includes('outdated optimize dep') ||
    lower.includes('chunkloaderror')
  );
}

export async function importWithRetry<T>(loader: () => Promise<T>): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 0; attempt <= RETRY_DELAYS_MS.length; attempt++) {
    try {
      return await loader();
    } catch (err) {
      lastErr = err;
      if (!isDynamicImportError(err) || attempt === RETRY_DELAYS_MS.length) {
        break;
      }
      await new Promise((resolve) => setTimeout(resolve, RETRY_DELAYS_MS[attempt]));
    }
  }

  if (typeof window !== 'undefined' && isDynamicImportError(lastErr)) {
    try {
      const prevRaw = window.sessionStorage.getItem(RELOAD_STORAGE_KEY);
      const prevTs = prevRaw ? Number(prevRaw) : 0;
      const now = Date.now();
      if (!Number.isFinite(prevTs) || now - prevTs > RELOAD_COOLDOWN_MS) {
        window.sessionStorage.setItem(RELOAD_STORAGE_KEY, String(now));
        window.location.reload();
        return new Promise<T>(() => {});
      }
    } catch {
      // Ignore sessionStorage restrictions in sandboxed iframes
    }
  }

  throw lastErr;
}

export function lazyWithRetry<T extends React.ComponentType<any>>(
  loader: () => Promise<{ default: T }>
): React.LazyExoticComponent<T> {
  return React.lazy(() => importWithRetry(loader));
}
