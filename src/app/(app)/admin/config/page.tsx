import { ActionForm } from '@/components/ActionForm';
import { requireAdmin } from '@/lib/auth';
import { CURRENCY } from '@/lib/config';
import { getSettings, listTypes, type Kind } from '@/lib/queries';
import { addType, saveSettings, setTypeActive } from './actions';

async function Types({ kind, title }: { kind: Kind; title: string }) {
  const types = await listTypes(kind);
  return (
    <section className="card">
      <h2>{title}</h2>
      <ul className="list">
        {types.map((t) => (
          <li key={t.id}>
            <span className={t.is_active ? '' : 'void'}>{t.name}{!t.is_active && ' (inactive)'}</span>
            <ActionForm action={setTypeActive} submit={t.is_active ? 'Deactivate' : 'Activate'} className="inline">
              <input type="hidden" name="kind" value={kind} />
              <input type="hidden" name="id" value={t.id} />
              <input type="hidden" name="active" value={t.is_active ? '0' : '1'} />
            </ActionForm>
          </li>
        ))}
      </ul>
      <ActionForm action={addType} submit="Add" className="row">
        <input type="hidden" name="kind" value={kind} />
        <label>New type<input name="name" maxLength={60} required /></label>
      </ActionForm>
      <p className="muted">Types are never deleted so past records keep their labels. Deactivate a type to hide it from entry forms.</p>
    </section>
  );
}

export default async function Config() {
  await requireAdmin();
  const s = await getSettings();
  return (
    <>
      <h1>Settings</h1>
      <section className="card">
        <h2>Church and opening balance</h2>
        <ActionForm action={saveSettings} submit="Save settings" className="grid">
          <label>Church name<input name="name" defaultValue={s.church_name} maxLength={120} required /></label>
          <label>Opening balance ({CURRENCY})<input name="opening" defaultValue={s.opening_balance} inputMode="decimal" required /></label>
        </ActionForm>
        <p className="muted">Funds available before the first recorded entry. Expenses are checked against opening balance + collections − expenses.</p>
      </section>
      <Types kind="collections" title="Collection types" />
      <Types kind="expenses" title="Expense types" />
    </>
  );
}
