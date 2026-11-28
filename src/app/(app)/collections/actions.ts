'use server';
import { requireUser } from '@/lib/auth';
import { addEntry, voidEntry } from '@/lib/entries';
import type { FormState } from '@/lib/errors';

export async function addCollection(fd: FormData): Promise<FormState> {
  return addEntry('collections', fd, await requireUser());
}
export async function voidCollection(fd: FormData): Promise<FormState> {
  return voidEntry('collections', fd, await requireUser());
}
