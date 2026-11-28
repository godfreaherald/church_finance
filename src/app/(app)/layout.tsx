import { InstallPrompt } from '@/components/InstallPrompt';
import { Nav } from '@/components/Nav';
import type { ReactNode } from 'react';
import { requireUser } from '@/lib/auth';
import { getSettings } from '@/lib/queries';
import { logout } from '../login/actions';

export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await requireUser();
  const { church_name } = await getSettings();
  const admin = user.role === 'admin';
  return (
    <>
      <header className="top">
        <strong>{church_name}</strong>
        <Nav admin={admin} />
        <div className="who">
          <InstallPrompt />
          <span className="who-name">{user.name} ({admin ? 'admin' : 'finance officer'})</span>
          <form action={logout}>
          <button className="btn alt">Sign out</button>
          </form>
        </div>
      </header>
      <main className="page">{children}</main>
    </>
  );
}
