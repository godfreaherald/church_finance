import { addDays, monthEnd, weekStart } from './dates';
import { toCents } from './money';

export type Pivot = {
  cols: string[];
  rows: { label: string; start: string; cells: Record<string, number>; total: number }[];
  totals: Record<string, number>;
  grand: number;
};

/** Groups entries by week (Sun-Sat) or calendar month, with one column per type. All values in cents. */
export function pivot(entries: { entry_date: string; type: string; amount: string }[], mode: 'week' | 'month'): Pivot {
  const cols = new Set<string>();
  const periods = new Map<string, { cells: Record<string, number>; total: number }>();
  const totals: Record<string, number> = {};
  let grand = 0;

  for (const e of entries) {
    const cents = toCents(e.amount);
    const start = mode === 'week' ? weekStart(e.entry_date) : `${e.entry_date.slice(0, 7)}-01`;
    const p = periods.get(start) ?? { cells: {}, total: 0 };
    p.cells[e.type] = (p.cells[e.type] ?? 0) + cents;
    p.total += cents;
    periods.set(start, p);
    cols.add(e.type);
    totals[e.type] = (totals[e.type] ?? 0) + cents;
    grand += cents;
  }

  const label = (start: string) =>
    mode === 'week'
      ? `${start} to ${addDays(start, 6)}`
      : new Date(`${start}T00:00:00Z`).toLocaleString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });

  return {
    cols: [...cols].sort(),
    rows: [...periods.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([start, p]) => ({ label: label(start), start, ...p })),
    totals,
    grand,
  };
}

export { monthEnd };
