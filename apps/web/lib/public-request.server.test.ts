import { readBoundedBody, readJsonBody } from '@luminol/validation/http-body';
import { afterEach, expect, it, vi } from 'vitest';
import {
  trustedClientAddress,
  validateJsonRequest,
} from './public-request.server';

const url = 'https://academy.example/api/enquiries';
const encoder = new TextEncoder();

afterEach(() => vi.unstubAllEnvs());

it('enforces a byte limit with no content-length, even for multibyte text', async () => {
  const request = new Request(url, { method: 'POST', body: 'مرحبا' });
  expect(request.headers.get('content-length')).toBeNull();
  await expect(readBoundedBody(request, 5)).resolves.toMatchObject({
    status: 413,
  });
});

it('cancels reading immediately after the byte limit is exceeded', async () => {
  const cancel = vi.fn();
  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(encoder.encode('over the limit'));
    },
    cancel,
  });
  const request = new Request(url, {
    method: 'POST',
    body: stream,
    duplex: 'half',
  } as RequestInit);
  await expect(readBoundedBody(request, 4)).resolves.toMatchObject({
    status: 413,
  });
  expect(cancel).toHaveBeenCalledOnce();
});

it('rejects invalid UTF-8 before parsing JSON', async () => {
  const request = new Request(url, {
    method: 'POST',
    body: Uint8Array.of(0xff),
  });
  await expect(readJsonBody(request, 16)).resolves.toMatchObject({
    status: 400,
  });
});

it('rejects a foreign origin and misleading media type', () => {
  expect(
    validateJsonRequest(
      new Request(url, {
        headers: {
          origin: 'https://other.example',
          'content-type': 'application/json',
        },
      }),
    ),
  ).toMatchObject({ status: 403 });
  expect(
    validateJsonRequest(
      new Request(url, {
        headers: { 'content-type': 'text/plain; example=application/json' },
      }),
    ),
  ).toMatchObject({ status: 415 });
});

it('uses only validated proxy addresses at the Vercel boundary', () => {
  const request = new Request(url, {
    headers: {
      'x-forwarded-for': '203.0.113.8',
      'x-vercel-forwarded-for': '2001:0db8:0:0::1',
    },
  });
  vi.stubEnv('VERCEL', '');
  expect(trustedClientAddress(request)).toBeNull();
  vi.stubEnv('VERCEL', '1');
  expect(trustedClientAddress(request)).toBe('2001:db8::1');
  expect(
    trustedClientAddress(
      new Request(url, {
        headers: { 'x-forwarded-for': 'not-an-address' },
      }),
    ),
  ).toBeNull();
});

it('accepts the externally visible host when Next.js uses an internal URL', () => {
  vi.stubEnv('VERCEL', '1');
  const headers = {
    host: 'academy.example',
    'x-forwarded-host': 'unrelated.example',
    'content-type': 'application/json',
  };
  const makeRequest = (origin: string) =>
    new Request('http://localhost:3000/api/enquiries', {
      headers: { ...headers, origin },
    });
  expect(
    validateJsonRequest(makeRequest('https://academy.example')),
  ).toBeNull();
  expect(
    validateJsonRequest(makeRequest('https://unrelated.example')),
  ).toMatchObject({ status: 403 });
});

const proxyFixture = 'local_test_fixture_only_32_characters';
function customProxyRequest(overrides: Record<string, string> = {}) {
  vi.stubEnv('VERCEL', '');
  vi.stubEnv('LUMINOL_TRUSTED_PROXY_SECRET', proxyFixture);
  vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://academy.example');
  return new Request('http://internal.test/api/assistant', {
    headers: {
      origin: 'https://academy.example',
      host: 'internal.test',
      'content-type': 'application/json',
      'x-forwarded-host': 'unrelated.example',
      'x-forwarded-proto': 'http',
      'x-forwarded-for': '192.0.2.23',
      'x-luminol-proxy-token': proxyFixture,
      'x-luminol-client-ip': '2001:0db8:0:0::1',
      ...overrides,
    },
  });
}

it('uses the pinned HTTPS origin and one real peer delivered by the authenticated proxy', () => {
  const request = customProxyRequest();
  expect(validateJsonRequest(request)).toBeNull();
  expect(trustedClientAddress(request)).toBe('2001:db8::1');
  expect(
    validateJsonRequest(
      customProxyRequest({ origin: 'https://unrelated.example' }),
    ),
  ).toMatchObject({ status: 403 });
  expect(
    validateJsonRequest(customProxyRequest({ 'sec-fetch-site': 'cross-site' })),
  ).toMatchObject({ status: 403 });
  expect(
    trustedClientAddress(
      customProxyRequest({ 'x-luminol-client-ip': '192.0.2.1,192.0.2.2' }),
    ),
  ).toBeNull();
});

it.each(['', 'incorrect', 'wrong_test_fixture_only_32_characters'])(
  'denies a request without the correct private intermediary proof',
  (token) => {
    const request = customProxyRequest({ 'x-luminol-proxy-token': token });
    expect(validateJsonRequest(request)).toMatchObject({ status: 403 });
    expect(trustedClientAddress(request)).toBeNull();
  },
);

it.each([
  '',
  'http://academy.example',
  'https://u@academy.example',
  'https://academy.example/path',
])('fails closed on an invalid custom HTTPS origin', (origin) => {
  const request = customProxyRequest();
  vi.stubEnv('NEXT_PUBLIC_SITE_URL', origin);
  expect(validateJsonRequest(request)).toMatchObject({ status: 403 });
  expect(trustedClientAddress(request)).toBeNull();
});

it('fails closed with a malformed configured proxy secret and does not trust custom headers when unset', () => {
  const request = customProxyRequest();
  vi.stubEnv('LUMINOL_TRUSTED_PROXY_SECRET', 'bad');
  expect(validateJsonRequest(request)).toMatchObject({ status: 403 });
  vi.stubEnv('LUMINOL_TRUSTED_PROXY_SECRET', '');
  expect(trustedClientAddress(request)).toBeNull();
  expect(validateJsonRequest(request)).toMatchObject({ status: 403 });
});
