export interface VisitStats {
  totalVisits: number;
  todayVisits: number;
  lastVisitDate: string;
}

export const VISIT_STORAGE_KEYS = {
  totalVisits: 'total_visits',
  todayVisits: 'today_visits',
  lastVisitDate: 'last_visit_date',
  sessionFlag: 'visit_counted_session',
} as const;

export const DEFAULT_TOTAL_VISITS = 3250;

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseNonNegativeInt(raw: string | null, fallback: number): number {
  if (raw === null) return fallback;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed < 0) return fallback;
  return parsed;
}

export function getVisitStats(): VisitStats {
  const today = getLocalDateKey();
  try {
    const totalVisits = parseNonNegativeInt(
      window.localStorage.getItem(VISIT_STORAGE_KEYS.totalVisits),
      DEFAULT_TOTAL_VISITS
    );
    const savedDate = window.localStorage.getItem(VISIT_STORAGE_KEYS.lastVisitDate);
    const todayVisits =
      savedDate === today
        ? parseNonNegativeInt(window.localStorage.getItem(VISIT_STORAGE_KEYS.todayVisits), 0)
        : 0;

    return {
      totalVisits,
      todayVisits,
      lastVisitDate: savedDate === today ? today : today,
    };
  } catch {
    return {
      totalVisits: DEFAULT_TOTAL_VISITS,
      todayVisits: 0,
      lastVisitDate: today,
    };
  }
}

/**
 * Records a page visit for ANY visitor (guest, student, teacher, admin) into localStorage,
 * resetting `today_visits` when `last_visit_date` changes to a new YYYY-MM-DD day,
 * and guarding against repeated F5 refreshes via sessionStorage.
 */
export function recordAndGetVisitStats(): VisitStats {
  const today = getLocalDateKey();

  try {
    const ls = window.localStorage;
    const ss = window.sessionStorage;

    let totalVisits = parseNonNegativeInt(
      ls.getItem(VISIT_STORAGE_KEYS.totalVisits),
      DEFAULT_TOTAL_VISITS
    );
    const savedDate = ls.getItem(VISIT_STORAGE_KEYS.lastVisitDate);
    let todayVisits =
      savedDate === today
        ? parseNonNegativeInt(ls.getItem(VISIT_STORAGE_KEYS.todayVisits), 0)
        : 0;

    const sessionMarker = ss.getItem(VISIT_STORAGE_KEYS.sessionFlag);
    const alreadyCountedThisSession = sessionMarker === today;

    if (!alreadyCountedThisSession) {
      totalVisits += 1;
      todayVisits += 1;
      ss.setItem(VISIT_STORAGE_KEYS.sessionFlag, today);
    }

    ls.setItem(VISIT_STORAGE_KEYS.totalVisits, String(totalVisits));
    ls.setItem(VISIT_STORAGE_KEYS.todayVisits, String(todayVisits));
    ls.setItem(VISIT_STORAGE_KEYS.lastVisitDate, today);

    return {
      totalVisits,
      todayVisits,
      lastVisitDate: today,
    };
  } catch {
    return {
      totalVisits: DEFAULT_TOTAL_VISITS,
      todayVisits: 1,
      lastVisitDate: today,
    };
  }
}

export function formatVisitCount(value: number): string {
  return Math.max(0, Math.floor(value)).toLocaleString('en-US');
}
