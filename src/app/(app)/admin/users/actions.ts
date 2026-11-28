'use server';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { audit } from '@/lib/audit';
import { requireAdmin } from '@/lib/auth';
import { exec } from '@/lib/db';
import { fail, type FormState } from '@/lib/errors';
import { hashPassword, passwordSchema } from '@/lib/password';

export async function createUser(fd: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const p = z
    .object({
      name: z.string().trim().min(2, 'Enter a name').max(120),
      email: z.string().trim().toLowerCase().email('Enter a valid email').max(190),
      role: z.enum(['admin', 'finance_officer']),
      password: passwordSchema,
    })
    .safeParse(Object.fromEntries(fd));
  if (!p.success) return { error: p.error.issues[0].message };
  try {
    const r = await exec('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)', [
      p.data.name, p.data.email, await hashPassword(p.data.password), p.data.role,
    ]);
    await audit(admin.id, 'user.create', 'users', r.insertId, `${p.data.email} (${p.data.role})`);
  } catch (e) {
    return fail(e);
  }
  revalidatePath('/admin/users');
  return { ok: 'User created. Share the password with them securely.' };
}

export async function setUserActive(fd: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const id = Number(fd.get('id'));
  const active = fd.get('active') === '1' ? 1 : 0;
  if (!Number.isInteger(id) || id <= 0) return { error: 'Invalid user.' };
  if (id === admin.id) return { error: 'You cannot deactivate your own account.' };
  try {
    await exec('UPDATE users SET is_active = ?, failed_attempts = 0, locked_until = NULL WHERE id = ?', [active, id]);
    await audit(admin.id, 'user.active', 'users', id, String(active));
  } catch (e) {
    return fail(e);
  }
  revalidatePath('/admin/users');
  return { ok: active ? 'User activated.' : 'User deactivated.' };
}

export async function resetPassword(fd: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const id = Number(fd.get('id'));
  const pw = passwordSchema.safeParse(fd.get('password'));
  if (!Number.isInteger(id) || id <= 0) return { error: 'Invalid user.' };
  if (!pw.success) return { error: pw.error.issues[0].message };
  try {
    await exec('UPDATE users SET password_hash = ?, failed_attempts = 0, locked_until = NULL WHERE id = ?', [
      await hashPassword(pw.data), id,
    ]);
    await audit(admin.id, 'user.reset_password', 'users', id, '');
  } catch (e) {
    return fail(e);
  }
  return { ok: 'Password updated.' };
}
