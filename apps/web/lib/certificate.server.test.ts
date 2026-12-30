import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  consume: vi.fn(),
  findFirst: vi.fn(),
  deleteMany: vi.fn(),
}));
vi.mock('./public-rate-limit.server', () => ({
  consumePublicRateLimit: mocks.consume,
}));
vi.mock('@luminol/database', () => ({
  db: {
    certificate: { findFirst: mocks.findFirst },
    rateLimitBucket: { deleteMany: mocks.deleteMany },
  },
}));

import {
  enforceCertificateVerificationLimit,
  getPublicCertificate,
} from './certificate.server';

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv('VERCEL', '1');
  mocks.consume.mockResolvedValue(null);
});
afterEach(() => vi.unstubAllEnvs());

describe('public certificate lookup', () => {
  it('uses the same validated client bucket for all verification requests', async () => {
    const headers = new Headers({
      'x-forwarded-for': '192.0.2.1',
      'x-vercel-forwarded-for': '2001:0db8::1',
    });
    await enforceCertificateVerificationLimit(headers);
    await enforceCertificateVerificationLimit(headers);
    expect(mocks.consume.mock.calls).toEqual([
      ['certificate', '2001:db8::1', null],
      ['certificate', '2001:db8::1', null],
    ]);
  });

  it('shares an unattributed bucket for untrusted addresses', async () => {
    await enforceCertificateVerificationLimit(
      new Headers({ 'x-forwarded-for': 'invalid' }),
    );
    expect(mocks.consume).toHaveBeenCalledWith('certificate', null, null);
  });

  it.each([{ retryAfter: 30 }, { unavailable: true }])(
    'fails closed when the limiter returns %j',
    async (result) => {
      mocks.consume.mockResolvedValue(result);
      await expect(
        enforceCertificateVerificationLimit(new Headers()),
      ).rejects.toThrow('Verification unavailable');
    },
  );

  it('only reads explicitly public certificates and rejects malformed IDs', async () => {
    await expect(getPublicCertificate('short')).resolves.toBeNull();
    expect(mocks.findFirst).not.toHaveBeenCalled();
    const id = 'test-fixture-verification-123456';
    mocks.findFirst.mockResolvedValue(null);
    await expect(getPublicCertificate(id)).resolves.toBeNull();
    expect(mocks.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { verificationId: id, publiclyVisible: true },
      }),
    );
  });
});
