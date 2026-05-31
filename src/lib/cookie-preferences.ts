/**
 * Read a preference value from a Next.js request cookie store. Shared by the
 * dashboard layout (single `cookies()` call) and `getPreference` in server actions.
 */
export function getPreferenceFromCookieStore<T extends string>(
  cookieStore: { get: (name: string) => { value: string } | undefined },
  key: string,
  allowed: readonly T[],
  fallback: T,
): T {
  const value = cookieStore.get(key)?.value?.trim();
  return allowed.includes(value as T) ? (value as T) : fallback;
}
