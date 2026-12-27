import { randomUUID, timingSafeEqual } from 'node:crypto';
import { isIP } from 'node:net';

export function responseHeaders(): Headers {
  return new Headers({
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'X-Request-Id': randomUUID(),
  });
}

// A custom proxy must overwrite both private ingress headers. Never infer
// its authority from an arbitrary Forwarded or X-Forwarded-* header.
function customIngress(
  request: Pick<Request, 'headers'>,
): { kind: 'none' | 'rejected' } | { kind: 'verified'; origin: string } {
  const secret = process.env.LUMINOL_TRUSTED_PROXY_SECRET;
  if (process.env.VERCEL === '1' || !secret) return { kind: 'none' };
  const received = request.headers.get('x-luminol-proxy-token');
  if (
    !/^[a-zA-Z0-9_-]{32,128}$/.test(secret) ||
    !received ||
    received.length !== secret.length ||
    !/^[a-zA-Z0-9_-]+$/.test(received) ||
    !timingSafeEqual(Buffer.from(received), Buffer.from(secret))
  )
    return { kind: 'rejected' };
  try {
    const external = new URL(process.env.NEXT_PUBLIC_SITE_URL ?? '');
    if (
      external.protocol !== 'https:' ||
      external.username ||
      external.password ||
      external.pathname !== '/' ||
      external.search ||
      external.hash
    ) {
      return { kind: 'rejected' };
    }
    return { kind: 'verified', origin: external.origin };
  } catch {
    return { kind: 'rejected' };
  }
}

export function trustedClientAddress(
  request: Pick<Request, 'headers'>,
): string | null {
  let address: string | undefined;
  if (process.env.VERCEL === '1') {
    const forwarded =
      request.headers.get('x-vercel-forwarded-for') ??
      request.headers.get('x-forwarded-for');
    address = forwarded?.split(',')[0]?.trim();
  } else if (customIngress(request).kind === 'verified') {
    // This must be one concrete peer address supplied by the last trusted hop.
    address = request.headers.get('x-luminol-client-ip')?.trim();
  }
  if (!address || address.includes('%')) return null;
  const version = isIP(address);
  if (version === 6)
    return new URL(`http://[${address}]/`).hostname.slice(1, -1);
  return version === 4 ? address : null;
}

type JsonFailure = { status: 403 | 415; error: string };

export function validateJsonRequest(request: Request): JsonFailure | null {
  const origin = request.headers.get('origin');
  const url = new URL(request.url);
  // Next.js can build Request.url from its internal listen address. Use the
  // request Host for the browser-visible host, never X-Forwarded-Host.
  const host = request.headers.get('host')?.toLowerCase() || url.host;
  const protocol = process.env.VERCEL === '1' ? 'https:' : url.protocol;
  const ingress = customIngress(request);
  const expectedOrigin =
    ingress.kind === 'verified' ? ingress.origin : `${protocol}//${host}`;
  if (
    ingress.kind === 'rejected' ||
    request.headers.get('sec-fetch-site')?.toLowerCase() === 'cross-site' ||
    (origin !== null && origin !== expectedOrigin)
  ) {
    return { status: 403, error: 'Cross-site submission is not allowed' };
  }

  const mediaType = request.headers
    .get('content-type')
    ?.split(';', 1)[0]
    ?.trim();
  if (mediaType?.toLowerCase() !== 'application/json') {
    return { status: 415, error: 'Content-Type must be application/json' };
  }

  return null;
}
