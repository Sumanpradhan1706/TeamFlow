/**
 * Validates a `returnUrl` query parameter to prevent open-redirect vulnerabilities.
 * Allows only relative internal paths starting with `/` (not `//`) and
 * excluding `/login` and `/register`. Falls back to `/dashboard`.
 */
export function resolveSafeReturnUrl(returnUrl: string | null | undefined): string {
  if (!returnUrl) {
    return '/dashboard';
  }

  const trimmed = returnUrl.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) {
    return '/dashboard';
  }

  if (
    trimmed === '/login' ||
    trimmed.startsWith('/login?') ||
    trimmed === '/register' ||
    trimmed.startsWith('/register?')
  ) {
    return '/dashboard';
  }

  return trimmed;
}
