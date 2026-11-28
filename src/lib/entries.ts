import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { audit } from './audit';
import type { SessionUser } from './auth';
import { CURRENCY } from './config';
import { todayStr, isValidDate } from './dates';
import { exec, rows, tx } from './db';
import { UserError, fail, type FormState } from './errors';
import { fmtCents, toCents } from './money';
import { META, balanceCents, type Kind } from './queries';

const entrySchema = z.object({
  date: z
    .string()
    .refine(isValidDate, 'Enter a valid date')
    .refine((d) => d <= todayStr(), 'Date cannot be in the future'),
  typeId: z.coerce.number().int().positive('Select a type'),
  amount: z
    .string()
    .trim()
    .regex(/^\d{1,12}(\.\d{1,2})?$/, 'Enter a valid amount (up to 2 decimals)')
    .refine((v) => Number(v) > 0, 'Amount must be greater than zero'),
  description: z.string().trim().min(3, 'Add a short description').max(255, 'Description is too long'),
});

const lockSettings = (c: Parameters<Parameters<typeof tx>[0]>[0]) =>
  rows('SELECT id FROM settings WHERE id = 1 FOR UPDATE', [], c); // serialises balance-affecting writes

export async function addEntry(kind: Kind, fd: FormData, user: SessionUser): Promise<FormState> {
  const p = entrySchema.safeParse({
    date: fd.get('date'),
    typeId: fd.get('typeId'),
    amount: fd.get('amount'),
    description: fd.get('description'),
  });
  if (!p.success) return { error: p.error.issues[0].message };
  const { date, typeId, amount, description } = p.data;
  const m = META[kind];

  try {
    await tx(async (c) => {
      const [t] = await rows(`SELECT id FROM ${m.types} WHERE id = ? AND is_active = 1`, [typeId], c);
      if (!t) throw new UserError('That type is not available. Pick another.');

      if (kind === 'expenses') {
        await lockSettings(c);
        const available = await balanceCents(c);
        if (toCents(amount) > available) {
          throw new UserError(
            `Insufficient funds. Available balance is ${CURRENCY} ${fmtCents(Math.max(available, 0))}; this expense is ${CURRENCY} ${fmtCents(toCents(amount))}.`,
          );
        }
      }
      const r = await exec(
        `INSERT INTO ${m.table} (${m.dateCol}, type_id, amount, description, recorded_by) VALUES (?, ?, ?, ?, ?)`,
        [date, typeId, amount, description, user.id],
        c,
      );
      await audit(user.id, `${kind}.create`, m.table, r.insertId, `${amount} on ${date}`, c);
    });
  } catch (e) {
    return fail(e);
  }
  revalidatePath('/', 'layout');
  return { ok: kind === 'collections' ? 'Collection recorded.' : 'Expense recorded.' };
}

export async function voidEntry(kind: Kind, fd: FormData, user: SessionUser): Promise<FormState> {
  if (user.role !== 'admin') return { error: 'Only an admin can void entries.' };
  const id = Number(fd.get('id'));
  const reason = String(fd.get('reason') ?? '').trim();
  if (!Number.isInteger(id) || id <= 0) return { error: 'Invalid entry.' };
  if (reason.length < 5) return { error: 'Give a reason (at least 5 characters).' };
  const m = META[kind];

  try {
    await tx(async (c) => {
      await lockSettings(c);
      const [row] = await rows<{ amount: string }>(
        `SELECT amount FROM ${m.table} WHERE id = ? AND status = 'active' FOR UPDATE`,
        [id],
        c,
      );
      if (!row) throw new UserError('Entry not found or already voided.');
      if (kind === 'collections' && (await balanceCents(c)) - toCents(row.amount) < 0) {
        throw new UserError('Cannot void: part of this money has already been spent, so the balance would go negative.');
      }
      await exec(
        `UPDATE ${m.table} SET status = 'void', void_reason = ?, voided_by = ?, voided_at = NOW() WHERE id = ?`,
        [reason.slice(0, 255), user.id, id],
        c,
      );
      await audit(user.id, `${kind}.void`, m.table, id, reason, c);
    });
  } catch (e) {
    return fail(e);
  }
  revalidatePath('/', 'layout');
  return { ok: 'Entry voided.' };
}
