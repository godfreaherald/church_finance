'use server';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { audit } from '@/lib/audit';
import { requireAdmin } from '@/lib/auth';
import { exec, rows, tx } from '@/lib/db';
import { UserError, fail, type FormState } from '@/lib/errors';
import { toCents } from '@/lib/money';
import { META, balanceCents } from '@/lib/queries';

const kindSchema = z.enum(['collections', 'expenses']);

export async function saveSettings(fd: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const p = z
    .object({
      name: z.string().trim().min(2, 'Enter the church name').max(120),
      opening: z.string().trim().regex(/^\d{1,12}(\.\d{1,2})?$/, 'Opening balance must be 0 or more, up to 2 decimals'),
    })
    .safeParse({ name: fd.get('name'), opening: fd.get('opening') });
  if (!p.success) return { error: p.error.issues[0].message };

  try {
    await tx(async (c) => {
      const [old] = await rows<{ opening_balance: string }>('SELECT opening_balance FROM settings WHERE id = 1 FOR UPDATE', [], c);
      const projected = (await balanceCents(c)) - toCents(old.opening_balance) + toCents(p.data.opening);
      if (projected < 0) throw new UserError('That opening balance would make the current balance negative.');
      await exec('UPDATE settings SET church_name = ?, opening_balance = ? WHERE id = 1', [p.data.name, p.data.opening], c);
      await audit(admin.id, 'settings.update', 'settings', 1, `opening ${old.opening_balance} -> ${p.data.opening}`, c);
    });
  } catch (e) {
    return fail(e);
  }
  revalidatePath('/', 'layout');
  return { ok: 'Settings saved.' };
}

export async function addType(fd: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const kind = kindSchema.safeParse(fd.get('kind'));
  const name = z.string().trim().min(2, 'Name is too short').max(60, 'Name is too long').safeParse(fd.get('name'));
  if (!kind.success) return { error: 'Invalid type.' };
  if (!name.success) return { error: name.error.issues[0].message };
  try {
    const r = await exec(`INSERT INTO ${META[kind.data].types} (name) VALUES (?)`, [name.data]);
    await audit(admin.id, 'type.create', META[kind.data].types, r.insertId, name.data);
  } catch (e) {
    return fail(e);
  }
  revalidatePath('/', 'layout');
  return { ok: 'Type added.' };
}

export async function setTypeActive(fd: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const kind = kindSchema.safeParse(fd.get('kind'));
  const id = Number(fd.get('id'));
  if (!kind.success || !Number.isInteger(id)) return { error: 'Invalid request.' };
  const active = fd.get('active') === '1' ? 1 : 0;
  try {
    await exec(`UPDATE ${META[kind.data].types} SET is_active = ? WHERE id = ?`, [active, id]);
    await audit(admin.id, 'type.active', META[kind.data].types, id, String(active));
  } catch (e) {
    return fail(e);
  }
  revalidatePath('/', 'layout');
  return { ok: active ? 'Type activated.' : 'Type deactivated.' };
}
