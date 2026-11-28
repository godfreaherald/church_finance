import { redirect } from 'next/navigation';
import { ActionForm } from '@/components/ActionForm';
import { getCurrentUser } from '@/lib/auth';
import { getSettings } from '@/lib/queries';
import { login } from './actions';

export default async function LoginPage() {
  if (await getCurrentUser()) redirect('/');
  const { church_name } = await getSettings();
  return (
    <main className="login">
      <h1>{church_name}</h1>
      <p className="muted">Finance records. Sign in to continue.</p>
      <ActionForm action={login} submit="Sign in" className="stack card">
        <label>Email<input type="email" name="email" autoComplete="username" required /></label>
        <label>Password<input type="password" name="password" autoComplete="current-password" required /></label>
      </ActionForm>
    </main>
  );
}
