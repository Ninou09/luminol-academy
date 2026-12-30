import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import CertificatePage from './page';
const mock = vi.hoisted(() => ({ findFirst: vi.fn(), locale: 'en' }));
vi.mock('@luminol/auth', () => ({
  requireUser: async () => ({ id: 'student-id' }),
  AuthorizationError: class extends Error {},
}));
vi.mock('@luminol/database', () => ({
  db: { certificate: { findFirst: mock.findFirst } },
}));
vi.mock('@luminol/localization', () => ({
  formatLocalizedDate: () => 'date',
  localizeHref: () => '/en',
}));
vi.mock('next/link', () => ({ default: () => null }));
vi.mock('../../../components/portal-header', () => ({
  PortalHeader: () => null,
}));
vi.mock('../../../lib/request-locale', () => ({
  getPortalRequestLocale: async () => mock.locale,
}));
vi.mock('../../../lib/portal-direction', () => ({ getPortalArrow: () => '' }));
vi.mock('../../../lib/portal-localization', () => ({
  getPortalCopy: () => ({
    shell: { dashboard: 'Dashboard' },
    certificate: {
      title: 'Certificate',
      certifies: 'POSITIVE-CERTIFY',
      completed: 'POSITIVE-COMPLETE',
      printHint: 'PRINT-HINT',
      scopeNotice: 'Scope',
      issued: 'Issued',
      serial: 'Serial',
      status: 'Status',
    },
  }),
  getPortalStatusLabel: (_locale: string, status: string) => status,
}));
const base = {
  serialNumber: 'serial',
  recipientNameSnapshot: 'Synthetic Learner',
  recipientName: null,
  courseTitleSnapshot: 'Synthetic Course',
  issuerNameSnapshot: 'Academy',
  issuedAt: new Date(),
  status: 'ACTIVE',
  revokedAt: null,
};
const render = async () =>
  renderToStaticMarkup(
    await CertificatePage({
      params: Promise.resolve({ certificateId: 'certificate-id' }),
    }),
  );
beforeEach(() => {
  vi.clearAllMocks();
  mock.locale = 'en';
  mock.findFirst.mockResolvedValue(base);
});
describe('own certificate lifecycle', () => {
  it('keeps own active credential and print guidance', async () => {
    const html = await render();
    expect(html).toContain('POSITIVE-CERTIFY');
    expect(html).toContain('PRINT-HINT');
    expect(mock.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'certificate-id', userId: 'student-id' },
      }),
    );
  });
  it.each(['en', 'fr', 'ar'])(
    'invalid historical record omits valid credential claims in %s',
    async (locale) => {
      mock.locale = locale;
      for (const value of [
        { status: 'REVOKED', revokedAt: new Date() },
        { status: 'SUPERSEDED', revokedAt: null },
        { status: 'ACTIVE', revokedAt: new Date() },
      ]) {
        mock.findFirst.mockResolvedValue({ ...base, ...value });
        const html = await render();
        expect(html).toContain('role="status"');
        expect(html).toContain(
          value.status === 'SUPERSEDED' ? 'SUPERSEDED' : 'REVOKED',
        );
        expect(html).toContain('Synthetic Learner');
        expect(html).not.toContain('POSITIVE-CERTIFY');
        expect(html).not.toContain('POSITIVE-COMPLETE');
        expect(html).not.toContain('PRINT-HINT');
      }
    },
  );
  it('foreign/missing certificate has no render output', async () => {
    mock.findFirst.mockResolvedValue(null);
    await expect(render()).rejects.toThrow();
  });
});
