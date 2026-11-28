'use server';
import { requireUser } from '@/lib/auth';
import { addEntry, voidEntry } from '@/lib/entries';
import type { FormState } from '@/lib/errors';

export async function addExpense(fd: FormData): Promise<FormState> {
  return addEntry('expenses', fd, await requireUser());
}
export async function voidExpense(fd: FormData): Promise<FormState> {
  return voidEntry('expenses', fd, await requireUser());
}
