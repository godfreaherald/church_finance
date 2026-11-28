import { pool, rows, type Q } from './db';
import { toCents } from './money';

export type Kind = 'collections' | 'expenses';

export const META = {
  collections: { table: 'collections', types: 'collection_types', dateCol: 'collection_date' },
  expenses: { table: 'expenses', types: 'expense_types', dateCol: 'expense_date' },
} as const;

export type Entry = {
  id: number;
  entry_date: string;
  type: string;
  amount: string;
  description: string;
  by_name: string;
  status: 'active' | 'void';
  void_reason: string | null;
};
export type TypeRow = { id: number; name: string; is_active: number };

export async function getSettings() {
  const [s] = await rows<{ church_name: string; opening_balance: string }>(
    'SELECT church_name, opening_balance FROM settings WHERE id = 1',
  );
  return s ?? { church_name: 'Church', opening_balance: '0.00' };
}

export const listTypes = (kind: Kind, activeOnly = false) =>
  rows<TypeRow>(`SELECT id, name, is_active FROM ${META[kind].types} ${activeOnly ? 'WHERE is_active = 1' : ''} ORDER BY name`);

/** Balance in cents: opening balance + active collections - active expenses (optionally only before a date). */
export async function balanceCents(db: Q = pool, before?: string): Promise<number> {
  const [r] = await rows<{ b: string }>(
    `SELECT (SELECT opening_balance FROM settings WHERE id = 1)
       + COALESCE((SELECT SUM(amount) FROM collections WHERE status = 'active' ${before ? 'AND collection_date < ?' : ''}), 0)
       - COALESCE((SELECT SUM(amount) FROM expenses WHERE status = 'active' ${before ? 'AND expense_date < ?' : ''}), 0) AS b`,
    before ? [before, before] : [],
    db,
  );
  return toCents(r.b);
}

export async function sumRange(kind: Kind, from: string, to: string): Promise<number> {
  const m = META[kind];
  const [r] = await rows<{ s: string }>(
    `SELECT COALESCE(SUM(amount), 0) AS s FROM ${m.table} WHERE status = 'active' AND ${m.dateCol} BETWEEN ? AND ?`,
    [from, to],
  );
  return toCents(r.s);
}

export function listEntries(kind: Kind, from: string, to: string, includeVoid: boolean, limit = 500) {
  const m = META[kind];
  return rows<Entry>(
    `SELECT e.id, e.${m.dateCol} AS entry_date, ty.name AS type, e.amount, e.description,
            u.name AS by_name, e.status, e.void_reason
       FROM ${m.table} e
       JOIN ${m.types} ty ON ty.id = e.type_id
       JOIN users u ON u.id = e.recorded_by
      WHERE e.${m.dateCol} BETWEEN ? AND ? ${includeVoid ? '' : "AND e.status = 'active'"}
      ORDER BY e.${m.dateCol} DESC, e.id DESC
      LIMIT ?`,
    [from, to, limit],
  );
}

export async function loadReportData(from: string, to: string) {
  const [collections, expenses, bf] = await Promise.all([
    listEntries('collections', from, to, false, 50000),
    listEntries('expenses', from, to, false, 50000),
    balanceCents(pool, from),
  ]);
  // Detail lists come newest-first; reports read better oldest-first.
  return { collections: collections.reverse(), expenses: expenses.reverse(), bf };
}

export function recentActivity() {
  return rows<{ kind: string; d: string; type: string; amount: string; description: string }>(
    `(SELECT 'Collection' AS kind, c.collection_date AS d, t.name AS type, c.amount, c.description
        FROM collections c JOIN collection_types t ON t.id = c.type_id WHERE c.status = 'active')
     UNION ALL
     (SELECT 'Expense' AS kind, x.expense_date AS d, t.name AS type, x.amount, x.description
        FROM expenses x JOIN expense_types t ON t.id = x.type_id WHERE x.status = 'active')
     ORDER BY d DESC LIMIT 8`,
  );
}
