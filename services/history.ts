import { FortuneResult } from '../types';

export interface HistoryRecord {
  id: string;
  createdAt: number;
  input: {
    name: string;
    birthDate: string;
    birthTime: string;
    zodiac: string;
  };
  result: FortuneResult;
  /** Downscaled aura image (see shareCard.toThumbnailDataUrl) — never the full-size original. */
  auraThumb: string | null;
}

const STORAGE_KEY = 'ziwei:history:v1';

/** Each record carries a ~40 KB thumbnail; 20 keeps us comfortably inside the 5 MB quota. */
export const MAX_RECORDS = 20;

export const newRecordId = (): string =>
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `r_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

function isRecord(value: unknown): value is HistoryRecord {
  if (!value || typeof value !== 'object') return false;
  const record = value as Partial<HistoryRecord>;
  return (
    typeof record.id === 'string' &&
    typeof record.createdAt === 'number' &&
    !!record.input &&
    typeof record.input.name === 'string' &&
    !!record.result &&
    typeof record.result.ziWeiSummary === 'string' &&
    Array.isArray(record.result.futureMilestones) &&
    !!record.result.personalityColor
  );
}

export function loadHistory(): HistoryRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    // Drop anything malformed rather than letting it crash the list render.
    return Array.isArray(parsed) ? parsed.filter(isRecord) : [];
  } catch (error) {
    console.warn('Could not read history, starting fresh.', error);
    return [];
  }
}

/**
 * Persist a record and return the new list. On quota errors we drop the oldest
 * entries and retry, so a big aura image can never block saving entirely.
 */
export function saveRecord(record: HistoryRecord): HistoryRecord[] {
  const existing = loadHistory().filter(item => item.id !== record.id);
  let next = [record, ...existing].slice(0, MAX_RECORDS);

  while (next.length > 0) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      return next;
    } catch (error) {
      if (next.length === 1) {
        console.warn('Could not persist history — storage is full.', error);
        return next;
      }
      next = next.slice(0, -1);
    }
  }
  return next;
}

export function deleteRecord(id: string): HistoryRecord[] {
  const next = loadHistory().filter(item => item.id !== id);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch (error) {
    console.warn('Could not update history.', error);
  }
  return next;
}

export function clearHistory(): HistoryRecord[] {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (error) {
    console.warn('Could not clear history.', error);
  }
  return [];
}

export const formatRecordDate = (timestamp: number): string =>
  new Date(timestamp).toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
