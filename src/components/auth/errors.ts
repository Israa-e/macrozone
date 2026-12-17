/** Clerk's message for the user, or `fallback`. Clerk's long message is already written for end users. */
export function authMessage(error: unknown, fallback: string): string {
  if (error && typeof error === 'object') {
    const e = error as { longMessage?: string; message?: string };
    return e.longMessage || e.message || fallback;
  }
  return fallback;
}
