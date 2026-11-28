'use server';
import { redirect } from 'next/navigation';
import { audit } from '@/lib/audit';
import { createSession, destroySession } from '@/lib/auth';
import { exec, rows } from '@/lib/db';
import { fail, type FormState } from '@/lib/errors';
import { dummyHash, verifyPassword } from '@/lib/password';

const MAX_ATTEMPTS = 5;

export async function login(fd: FormData): Promise<FormState> {
  const email = String(fd.get('email') ?? '').trim().toLowerCase();
  const password = String(fd.get('password') ?? '');
  if (!email || !password) return { error: 'Enter your email and password.' };
  const generic = { error: 'Invalid email or password.' };

  let userId = 0;
  try {
    const [u] = await rows<{ id: number; password_hash: string; is_active: number; failed_attempts: number; locked: number }>(
      `SELECT id, password_hash, is_active, failed_attempts,
              (locked_until IS NOT NULL AND locked_until > NOW()) AS locked
         FROM users WHERE email = ?`,
      [email],
    );
    if (!u) {
      await verifyPassword(password, await dummyHash()); // similar timing whether or not the email exists
      return generic;
    }
    if (u.locked) return { error: 'Too many failed attempts. Try again in 15 minutes.' };

    if (!(await verifyPassword(password, u.password_hash)) || !u.is_active) {
      const n = u.failed_attempts + 1;
      if (n >= MAX_ATTEMPTS) {
        await exec('UPDATE users SET failed_attempts = 0, locked_until = DATE_ADD(NOW(), INTERVAL 15 MINUTE) WHERE id = ?', [u.id]);
      } else {
        await exec('UPDATE users SET failed_attempts = ? WHERE id = ?', [n, u.id]);
      }
      return generic;
    }
    await exec('UPDATE users SET failed_attempts = 0, locked_until = NULL WHERE id = ?', [u.id]);
    await audit(u.id, 'auth.login', 'users', u.id, '');
    userId = u.id;
  } catch (e) {
    return fail(e);
  }
  await createSession(userId);
  redirect('/');
}

export async function logout() {
  await destroySession();
  redirect('/login');
}
