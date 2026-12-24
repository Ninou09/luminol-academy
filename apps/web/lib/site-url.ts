export const FALLBACK_PUBLIC_SITE_URL =
  'https://luminol-academy-web.vercel.app';

export function resolvePublicSiteUrl(): URL {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();

  try {
    const url = new URL(configured || FALLBACK_PUBLIC_SITE_URL);
    // Canonical identity must be a public HTTP(S) URL, never a credential-bearing URL.
    if (
      !['https:', 'http:'].includes(url.protocol) ||
      url.username ||
      url.password
    ) {
      return new URL(FALLBACK_PUBLIC_SITE_URL);
    }
    return new URL(url.origin);
  } catch {
    return new URL(FALLBACK_PUBLIC_SITE_URL);
  }
}

export function resolvePublicSiteOrigin(): string {
  return resolvePublicSiteUrl().origin;
}
