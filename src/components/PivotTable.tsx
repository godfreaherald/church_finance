import type { Pivot } from '@/lib/periods';
import { fmtCents } from '@/lib/money';

export function PivotTable({ title, data, first }: { title: string; data: Pivot; first: string }) {
  return (
    <section className="card">
      <h3>{title}</h3>
      {data.rows.length === 0 ? (
        <p className="muted">Nothing recorded in this range.</p>
      ) : (
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>{first}</th>
                {data.cols.map((c) => <th key={c} className="num">{c}</th>)}
                <th className="num">Total</th>
              </tr>
            </thead>
            <tbody>
              {data.rows.map((r) => (
                <tr key={r.start}>
                  <td>{r.label}</td>
                  {data.cols.map((c) => <td key={c} className="num">{fmtCents(r.cells[c] ?? 0)}</td>)}
                  <td className="num">{fmtCents(r.total)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td>Total</td>
                {data.cols.map((c) => <td key={c} className="num">{fmtCents(data.totals[c] ?? 0)}</td>)}
                <td className="num">{fmtCents(data.grand)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </section>
  );
}
