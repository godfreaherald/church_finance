export type FormState = { error?: string; ok?: string };

/** An error whose message is safe to show to the user. */
export class UserError extends Error {}

export function fail(e: unknown): FormState {
  if (e instanceof UserError) return { error: e.message };
  if ((e as { code?: string })?.code === 'ER_DUP_ENTRY') return { error: 'That already exists.' };
  console.error(e);
  return { error: 'Something went wrong. Please try again.' };
}
