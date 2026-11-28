'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const LINKS = [
  { href: '/', label: 'Home', admin: false },
  { href: '/collections', label: 'Collections', admin: false },
  { href: '/expenses', label: 'Expenses', admin: false },
  { href: '/reports', label: 'Reports', admin: true },
  { href: '/admin/config', label: 'Settings', admin: true },
  { href: '/admin/users', label: 'Users', admin: true },
];

export function Nav({ admin }: { admin: boolean }) {
  const path = usePathname();
  return (
    <nav className="nav" aria-label="Main">
      {LINKS.filter((l) => admin || !l.admin).map((l) => {
        const active = l.href === '/' ? path === '/' : path.startsWith(l.href);
        return (
          <Link key={l.href} href={l.href} aria-current={active ? 'page' : undefined}>
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}
