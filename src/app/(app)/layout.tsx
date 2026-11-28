import Link from 'next/link';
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
        <nav>
          <Link href="/">Dashboard</Link>
          <Link href="/collections">Tithes and offerings</Link>
          <Link href="/expenses">Expenses</Link>
          {admin && <Link href="/reports">Reports</Link>}
          {admin && <Link href="/admin/config">Settings</Link>}
          {admin && <Link href="/admin/users">Users</Link>}
        </nav>
        <form action={logout} className="who">
          <span>{user.name} ({admin ? 'admin' : 'finance officer'})</span>
          <button className="btn alt">Sign out</button>
        </form>
      </header>
      <main className="page">{children}</main>
    </>
  );
}
