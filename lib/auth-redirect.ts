/** Accept only an app-relative destination and verify the parsed origin. */
export function authDestination(value: string | null): string {
  if (!value?.startsWith("/") || /[\\\s]/.test(value)) return "/";
  const base = "https://koskita.invalid";
  const url = new URL(value, base);
  return url.origin === base ? `${url.pathname}${url.search}${url.hash}` : "/";
}
