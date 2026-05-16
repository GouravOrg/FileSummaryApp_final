export type QueueItem = {
  id: string;
  name: string;
  size: number;
  startedAt: number;
  finishedAt?: number;
  status: 'processing' | 'complete' | 'error';
};

const QUEUE_STORAGE_KEY = 'filesummary_daily_queue';

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export function loadPersistedQueue(): QueueItem[] {
  try {
    const raw = localStorage.getItem(QUEUE_STORAGE_KEY);
    if (!raw) return [];
    const { date, items } = JSON.parse(raw);
    if (date !== todayKey()) return [];
    return items as QueueItem[];
  } catch { return []; }
}

export function persistQueue(items: QueueItem[]): void {
  try {
    localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify({ date: todayKey(), items }));
  } catch { /* storage full or unavailable */ }
}
