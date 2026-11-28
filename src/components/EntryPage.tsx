import { ActionForm } from './ActionForm';
import type { SessionUser } from '@/lib/auth';
import { CURRENCY } from '@/lib/config';
import { todayStr } from '@/lib/dates';
import type { FormState } from '@/lib/errors';
import { fmt } from '@/lib/money';
import { listEntries, listTypes, type Kind } from '@/lib/queries';

type Action = (fd: FormData) => Promise<FormState>;

export async function EntryPage({
  kind, user, from, to, add, voidIt,
}: { kind: Kind; user: SessionUser; from: string; to: string; add: Action; voidIt: Action }) {
  const isC = kind === 'collections';
  const isAdmin = user.role === 'admin';
  const [types, entries] = await Promise.all([listTypes(kind, true), listEntries(kind, from, to, isAdmin)]);
  const today = todayStr();
  const total = entries.filter((e) => e.status === 'active').reduce((s, e) => s + Math.round(Number(e.amount) * 100), 0);

  return (
    <>
      <h1>{isC ? 'Tithes and offerings' : 'Expenses'}</h1>

      <section className="card">
        <h2>{isC ? 'Record a collection' : 'Record an expense'}</h2>
        <ActionForm action={add} submit={isC ? 'Save collection' : 'Save expense'} className="grid">
          <label>Date<input type="date" name="date" defaultValue={today} max={today} required /></label>
          <label>
            Type
            <select name="typeId" required defaultValue="">
              <option value="" disabled>Select…</option>
              {types.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </label>
          <label>Amount ({CURRENCY})<input name="amount" inputMode="decimal" placeholder="0.00" required /></label>
          <label className="wide">Description<input name="description" maxLength={255} placeholder="e.g. Sunday service, 2nd service" required /></label>
        </ActionForm>
      </section>

      <section className="card">
        <form method="get" className="row">
          <label>From<input type="date" name="from" defaultValue={from} max={today} /></label>
          <label>To<input type="date" name="to" defaultValue={to} max={today} /></label>
          <button className="btn alt">Filter</button>
        </form>
        {entries.length === 0 ? (
          <p className="muted">Nothing recorded between {from} and {to}.</p>
        ) : (
          <div className="scroll">
            <table className="stackable">
              <thead>
                <tr><th>Date</th><th>Type</th><th>Description</th><th className="num">Amount</th><th>By</th>{isAdmin && <th></th>}</tr>
              </thead>
              <tbody>
                {entries.map((e) => (
                  <tr key={e.id} className={e.status === 'void' ? 'void' : ''}>
                    <td data-label="Date">{e.entry_date}</td>
                    <td data-label="Type">{e.type}</td>
                    <td data-label="Description">{e.description}{e.status === 'void' && <em> (voided: {e.void_reason})</em>}</td>
                    <td className="num" data-label="Amount">{fmt(e.amount)}</td>
                    <td data-label="Recorded by">{e.by_name}</td>
                    {isAdmin && (
                      <td>
                        {e.status === 'active' && (
                          <details>
                            <summary>Void</summary>
                            <ActionForm action={voidIt} submit="Confirm void" danger className="stack">
                              <input type="hidden" name="id" value={e.id} />
                              <input name="reason" placeholder="Reason" minLength={5} required />
                            </ActionForm>
                          </details>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
              <tfoot><tr><td colSpan={3}>Total ({CURRENCY})</td><td className="num">{fmt(total / 100)}</td><td colSpan={isAdmin ? 2 : 1}></td></tr></tfoot>
            </table>
          </div>
        )}
        {entries.length >= 500 && <p className="muted">Showing the latest 500 entries. Narrow the date range to see others.</p>}
      </section>
    </>
  );
}
