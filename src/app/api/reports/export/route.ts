import type { NextRequest } from 'next/server';
import { z } from 'zod';
import { audit } from '@/lib/audit';
import { getCurrentUser } from '@/lib/auth';
import { CURRENCY } from '@/lib/config';
import { addDays, isValidDate, todayStr } from '@/lib/dates';
import { buildWorkbook } from '@/lib/excel';
import { getSettings, loadReportData } from '@/lib/queries';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const params = z.object({
  from: z.string().refine(isValidDate, 'Invalid "from" date'),
  to: z.string().refine(isValidDate, 'Invalid "to" date'),
  report: z.enum(['all', 'collections', 'expenses']).default('all'),
});

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return new Response('Unauthorized', { status: 401 });
  if (user.role !== 'admin') return new Response('Forbidden', { status: 403 });

  const p = params.safeParse(Object.fromEntries(req.nextUrl.searchParams));
  if (!p.success) return new Response(p.error.issues[0].message, { status: 400 });
  const { from, to, report } = p.data;
  if (from > to) return new Response('"From" must not be after "to"', { status: 400 });
  if (to > todayStr()) return new Response('"To" cannot be in the future', { status: 400 });
  if (addDays(from, 366 * 5) < to) return new Response('Maximum range is 5 years', { status: 400 });

  const [{ church_name }, data] = await Promise.all([getSettings(), loadReportData(from, to)]);
  const buf = await buildWorkbook({
    church: church_name,
    currency: CURRENCY,
    from,
    to,
    report,
    collections: data.collections,
    expenses: data.expenses,
    broughtForward: data.bf,
    generatedBy: user.name,
  });
  await audit(user.id, 'report.export', 'report', null, `${report} ${from}..${to}`);

  return new Response(new Uint8Array(buf), {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="church-finance_${report}_${from}_to_${to}.xlsx"`,
      'Cache-Control': 'no-store',
    },
  });
}
