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
