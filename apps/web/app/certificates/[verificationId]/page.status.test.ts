import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getPublicCopy } from '../../../lib/public-localization';

const mocks = vi.hoisted(() => ({
  locale: 'en',
  lookup: vi.fn(),
  limit: vi.fn(),
  notFound: vi.fn(() => {
    throw new Error('NOT_FOUND');
  }),
  photo: vi.fn(() => null),
  seal: vi.fn(() => null),
}));
vi.mock('next/headers', () => ({ headers: async () => new Headers() }));
vi.mock('next/navigation', () => ({ notFound: mocks.notFound }));
vi.mock('../../../lib/request-locale', () => ({
  getRequestLocale: async () => mocks.locale,
}));
vi.mock('../../../lib/certificate.server', () => ({
  getPublicCertificate: mocks.lookup,
  enforceCertificateVerificationLimit: mocks.limit,
}));
vi.mock('../../../components/site-shell', () => ({
  SiteHeader: () => null,
  SiteFooter: () => null,
}));
vi.mock('../../../components/gold-weave', () => ({ GoldWeave: () => null }));
vi.mock('../../../components/live-photo', () => ({ PhotoBand: mocks.photo }));
vi.mock('../../../components/glass-icon', () => ({ GlassIcon: mocks.seal }));
import Page from './page';

const verificationId = 'synthetic-only-certificate-id';
const certificate = {
  verificationId,
  serialNumber: 'SYN-2026-001',
  recipientNameSnapshot: 'Synthetic Student 012',
  recipientName: 'Legacy fixture',
  courseTitleSnapshot: 'Synthetic course',
  issuerNameSnapshot: 'Synthetic academy',
  issuedAt: new Date('2026-10-10T09:00:00Z'),
  revokedAt: null,
  status: 'ACTIVE',
};
const render = async () =>
  renderToStaticMarkup(
    await Page({ params: Promise.resolve({ verificationId }) }),
  );
beforeEach(() => {
  vi.clearAllMocks();
  mocks.lookup.mockResolvedValue(certificate);
  mocks.limit.mockResolvedValue(undefined);
});

describe('public certificate status presentation', () => {
  it.each(['en', 'fr', 'ar'] as const)(
    'presents a valid %s certificate without changing its confirmation',
    async (locale) => {
      mocks.locale = locale;
      const copy = getPublicCopy(locale).certificate;
      const html = await render();
      expect(html).toContain(copy.verifiedTitle);
      expect(html).toContain(copy.certifies);
      expect(html).toContain(copy.completed);
      expect(html).not.toContain(copy.revokedNotice);
      expect(html).toContain('Synthetic Student 012');
      expect(mocks.photo).toHaveBeenCalledOnce();
      expect(mocks.seal).toHaveBeenCalledOnce();
    },
  );
  for (const locale of ['en', 'fr', 'ar'] as const) {
    it.each([
      { status: 'REVOKED', revokedAt: null },
      { status: 'ACTIVE', revokedAt: new Date('2026-11-01T10:00:00Z') },
    ])(
      `shows ${locale} inactive record without attesting participation (%j)`,
      async (state) => {
        mocks.locale = locale;
        const copy = getPublicCopy(locale).certificate;
        mocks.lookup.mockResolvedValue({ ...certificate, ...state });
        const html = await render();
        expect(html).toContain(copy.revokedTitle);
        expect(html).toContain(copy.revokedCredential);
        expect(html).toContain(copy.revokedNotice);
        expect(html).not.toContain(copy.certifies);
        expect(html).not.toContain(copy.completed);
        expect(html.indexOf(copy.revokedNotice)).toBeLessThan(
          html.indexOf('Synthetic Student 012'),
        );
        expect(html).toContain('SYN-2026-001');
        expect(html).toContain('Synthetic course');
        expect(mocks.photo).not.toHaveBeenCalled();
        expect(mocks.seal).not.toHaveBeenCalled();
      },
    );
  }
  it('continues to fail closed before lookup when rate limiting is unavailable', async () => {
    mocks.limit.mockRejectedValue(new Error('synthetic limiter failure'));
    await expect(render()).rejects.toThrow('NOT_FOUND');
    expect(mocks.lookup).not.toHaveBeenCalled();
  });
  it('continues to show no public record for a missing certificate', async () => {
    mocks.lookup.mockResolvedValue(null);
    await expect(render()).rejects.toThrow('NOT_FOUND');
  });
});
