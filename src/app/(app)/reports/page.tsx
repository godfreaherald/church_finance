import { PivotTable } from '@/components/PivotTable';
import { requireAdmin } from '@/lib/auth';
import { CURRENCY } from '@/lib/config';
import { parseRange, todayStr } from '@/lib/dates';
import { fmtCents, toCents } from '@/lib/money';
import { pivot } from '@/lib/periods';
import { loadReportData } from '@/lib/queries';

export default async function Reports({ searchParams }: { searchParams: Promise<{ from?: string; to?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const { from, to } = parseRange(sp.from, sp.to);
  const today = todayStr();
  const { collections, expenses, bf } = await loadReportData(from, to);
  const totalC = collections.reduce((s, e) => s + toCents(e.amount), 0);
  const totalX = expenses.reduce((s, e) => s + toCents(e.amount), 0);

  return (
    <>
      <h1>Reports</h1>
      <section className="card">
        <form method="get" className="row">
          <label>From<input type="date" name="from" defaultValue={from} max={today} /></label>
          <label>To<input type="date" name="to" defaultValue={to} max={today} /></label>
          <label>
            Excel contents
            <select name="report" defaultValue="all">
              <option value="all">Collections and expenses</option>
              <option value="collections">Collections only</option>
              <option value="expenses">Expenses only</option>
            </select>
          </label>
          <button className="btn alt">Preview</button>
          <button className="btn" formAction="/api/reports/export">Download Excel</button>
        </form>
      </section>

      <div className="stats">
        <div className="card"><span className="muted">Brought forward</span><b>{CURRENCY} {fmtCents(bf)}</b></div>
        <div className="card"><span className="muted">Collections</span><b>{CURRENCY} {fmtCents(totalC)}</b></div>
        <div className="card"><span className="muted">Expenses</span><b>{CURRENCY} {fmtCents(totalX)}</b></div>
        <div className="card"><span className="muted">Closing balance</span><b>{CURRENCY} {fmtCents(bf + totalC - totalX)}</b></div>
      </div>

      <PivotTable title="Collections by week" data={pivot(collections, 'week')} first="Week (Sun to Sat)" />
      <PivotTable title="Collections by month" data={pivot(collections, 'month')} first="Month" />
      <PivotTable title="Expenses by week" data={pivot(expenses, 'week')} first="Week (Sun to Sat)" />
      <PivotTable title="Expenses by month" data={pivot(expenses, 'month')} first="Month" />
    </>
  );
}
