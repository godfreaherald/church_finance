import { EntryPage } from '@/components/EntryPage';
import { requireUser } from '@/lib/auth';
import { parseRange } from '@/lib/dates';
import { addExpense, voidExpense } from './actions';

export default async function Page({ searchParams }: { searchParams: Promise<{ from?: string; to?: string }> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const { from, to } = parseRange(sp.from, sp.to);
  return <EntryPage kind="expenses" user={user} from={from} to={to} add={addExpense} voidIt={voidExpense} />;
}
