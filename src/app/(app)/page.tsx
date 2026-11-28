import { requireUser } from '@/lib/auth';
import { CURRENCY } from '@/lib/config';
import { monthStart, todayStr } from '@/lib/dates';
import { fmt, fmtCents } from '@/lib/money';
import { balanceCents, recentActivity, sumRange } from '@/lib/queries';

export default async function Dashboard() {
  await requireUser();
  const today = todayStr();
  const start = monthStart(today);
  const [balance, inM, outM, recent] = await Promise.all([
    balanceCents(),
    sumRange('collections', start, today),
    sumRange('expenses', start, today),
    recentActivity(),
  ]);
  return (
    <>
      <h1>Dashboard</h1>
      <div className="stats">
        <div className="card"><span className="muted">Available balance</span><b className={balance <= 0 ? 'neg' : ''}>{CURRENCY} {fmtCents(balance)}</b></div>
        <div className="card"><span className="muted">Collected this month</span><b>{CURRENCY} {fmtCents(inM)}</b></div>
        <div className="card"><span className="muted">Spent this month</span><b>{CURRENCY} {fmtCents(outM)}</b></div>
      </div>
      <section className="card">
        <h2>Latest activity</h2>
        {recent.length === 0 ? (
          <p className="muted">No entries yet. Start by recording a collection.</p>
        ) : (
          <div className="scroll">
            <table className="stackable">
              <thead><tr><th>Date</th><th></th><th>Type</th><th>Description</th><th className="num">Amount</th></tr></thead>
              <tbody>
                {recent.map((r, i) => (
                  <tr key={i}>
                    <td data-label="Date">{r.d}</td><td data-label="Kind">{r.kind}</td><td data-label="Type">{r.type}</td><td data-label="Description">{r.description}</td>
                    <td data-label="Amount" className={`num ${r.kind === 'Expense' ? 'neg' : ''}`}>{r.kind === 'Expense' ? '-' : ''}{fmt(r.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
