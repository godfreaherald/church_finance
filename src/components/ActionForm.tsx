'use client';
import { useState, useTransition, type FormEvent, type ReactNode } from 'react';
import type { FormState } from '@/lib/errors';

export function ActionForm({
  action,
  submit,
  children,
  className,
  danger,
}: {
  action: (fd: FormData) => Promise<FormState>;
  submit: string;
  children: ReactNode;
  className?: string;
  danger?: boolean;
}) {
  const [state, setState] = useState<FormState>({});
  const [pending, start] = useTransition();

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    start(async () => {
      const r = await action(fd);
      setState(r);
      if (r.ok) form.reset(); // keep what the user typed when there is an error
    });
  }

  return (
    <form onSubmit={onSubmit} className={className}>
      {children}
      <button className={danger ? 'btn danger' : 'btn'} disabled={pending}>
        {pending ? 'Please wait…' : submit}
      </button>
      {state.error && <p className="msg err" role="alert">{state.error}</p>}
      {state.ok && <p className="msg ok" role="status">{state.ok}</p>}
    </form>
  );
}
