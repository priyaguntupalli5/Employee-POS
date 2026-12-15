import { useSyncExternalStore } from 'react';
import type { ItemKind } from './items';
import { storage } from './storage';

/**
 * What this employee did in the app on this phone: shown on Home as today's progress and
 * as "pick up where you left off". It stays on the phone; the POS has the real records.
 */
export type Activity = {
  at: number;
  kind: 'photos' | 'move';
  count: number;
  itemId?: string;
  itemKind?: ItemKind;
  title?: string;
  to?: string;
};

const KEY = 'evergreen-staff.activity';
let entries: Activity[] = [];
const listeners = new Set<() => void>();

storage.getJson<Activity[]>(KEY, []).then((saved) => {
  entries = saved;
  listeners.forEach((l) => l());
});

export function recordActivity(entry: Omit<Activity, 'at'>) {
  entries = [{ ...entry, at: Date.now() }, ...entries].slice(0, 100);
  storage.setJson(KEY, entries);
  listeners.forEach((l) => l());
}

export function clearActivity() {
  entries = [];
  storage.remove(KEY);
  listeners.forEach((l) => l());
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function useActivity() {
  return useSyncExternalStore(subscribe, () => entries, () => entries);
}

export function todayTotals(list: Activity[]) {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const today = list.filter((a) => a.at >= start.getTime());
  return {
    photos: today.filter((a) => a.kind === 'photos').reduce((n, a) => n + a.count, 0),
    moved: today.filter((a) => a.kind === 'move').reduce((n, a) => n + a.count, 0),
    items: new Set(today.filter((a) => a.itemId).map((a) => a.itemId)).size,
  };
}

/** The last few distinct items the employee worked on, newest first. */
export function recentItems(list: Activity[], limit = 6) {
  const seen = new Set<string>();
  const out: Activity[] = [];
  for (const a of list) {
    if (!a.itemId || !a.itemKind || seen.has(a.itemId)) continue;
    seen.add(a.itemId);
    out.push(a);
    if (out.length >= limit) break;
  }
  return out;
}

export function timeAgo(at: number) {
  const mins = Math.round((Date.now() - at) / 60_000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} h ago`;
  return new Date(at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}
