import { encodeSignatureHeader, SIGNATURE_HEADER_NAME } from '@sanity/webhook';
import { revalidateTag } from 'next/cache';
import { afterEach, expect, it, vi } from 'vitest';
import { SANITY_PUBLIC_CONTENT_TAG } from '../../../../lib/sanity';
import { POST } from './route';

vi.mock('next/cache', () => ({ revalidateTag: vi.fn() }));

const secret = 'fixture-webhook-secret';
const body = '{"_id":"programme-test"}';

function webhook(payload: string, signature?: string) {
  return new Request('https://academy.example/api/webhooks/sanity', {
    method: 'POST',
    body: payload,
    headers: signature ? { [SIGNATURE_HEADER_NAME]: signature } : {},
  });
}

afterEach(() => {
  vi.clearAllMocks();
  vi.unstubAllEnvs();
});

it('expires only the public content tag after a signed edit', async () => {
  vi.stubEnv('SANITY_WEBHOOK_SECRET', secret);
  const signature = await encodeSignatureHeader(body, Date.now(), secret);

  expect((await POST(webhook(body, signature))).status).toBe(204);
  expect(revalidateTag).toHaveBeenCalledOnce();
  expect(revalidateTag).toHaveBeenCalledWith(SANITY_PUBLIC_CONTENT_TAG, {
    expire: 0,
  });
});

it('rejects tampered payloads and fails closed when disabled', async () => {
  vi.stubEnv('SANITY_WEBHOOK_SECRET', secret);
  const signature = await encodeSignatureHeader(body, Date.now(), secret);

  expect((await POST(webhook('{}', signature))).status).toBe(401);
  expect((await POST(webhook(body))).status).toBe(401);
  vi.stubEnv('SANITY_WEBHOOK_SECRET', '');
  expect((await POST(webhook(body, signature))).status).toBe(503);
  expect(revalidateTag).not.toHaveBeenCalled();
});
