import { AuthorizationError, requireUser } from '@luminol/auth';
import { db } from '@luminol/database';
import { formatLocalizedDate, localizeHref } from '@luminol/localization';
import Link from 'next/link';
import { z } from 'zod';

import { PortalHeader } from '../../../components/portal-header';
import {
  getPortalCopy,
  getPortalStatusLabel,
} from '../../../lib/portal-localization';
import { getPortalArrow } from '../../../lib/portal-direction';
import { getPortalRequestLocale } from '../../../lib/request-locale';

export default async function CertificatePage({
  params,
}: {
  params: Promise<{ certificateId: string }>;
}) {
  const user = await requireUser();
  const locale = await getPortalRequestLocale();
  const portalCopy = getPortalCopy(locale);
  const copy = portalCopy.certificate;
  const { certificateId } = z
    .object({ certificateId: z.string().min(1).max(128) })
    .parse(await params);
  const certificate = await db.certificate.findFirst({
    where: { id: certificateId, userId: user.id },
    select: {
      serialNumber: true,
      recipientNameSnapshot: true,
      recipientName: true,
      courseTitleSnapshot: true,
      issuerNameSnapshot: true,
      issuedAt: true,
      status: true,
      revokedAt: true,
    },
  });
  if (!certificate) throw new AuthorizationError();
  const valid =
    certificate.status === 'ACTIVE' && certificate.revokedAt === null;
  const effectiveStatus =
    certificate.status === 'ACTIVE' && certificate.revokedAt !== null
      ? 'REVOKED'
      : certificate.status;
  const inactive = {
    en: 'This certificate is no longer valid. This record is retained for your information only.',
    fr: 'Ce certificat n’est plus valide. Cet enregistrement est conservé uniquement à titre informatif.',
    ar: 'هذه الشهادة لم تعد صالحة. يُحتفظ بهذا السجل للاطلاع فقط.',
  }[locale];

  return (
    <main>
      <PortalHeader />
      <div className="dashboard-shell">
        <Link href={localizeHref(locale, '/')}>
          {getPortalArrow(locale, 'back')} {portalCopy.shell.dashboard}
        </Link>
        <section
          className="dashboard-section"
          aria-labelledby="certificate-title"
        >
          <p className="eyebrow" dir="auto">
            {certificate.issuerNameSnapshot}
          </p>
          <h1 id="certificate-title">{copy.title}</h1>
          {valid ? (
            <p>{copy.certifies}</p>
          ) : (
            <p role="status" className="certificate-status-notice">
              {inactive}
            </p>
          )}
          <h2 dir="auto">
            {certificate.recipientNameSnapshot ?? certificate.recipientName}
          </h2>
          {valid && <p>{copy.completed}</p>}
          <h2 dir="auto">{certificate.courseTitleSnapshot}</h2>
          <dl>
            <dt>{copy.issued}</dt>
            <dd>
              {formatLocalizedDate(certificate.issuedAt, locale, {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })}
            </dd>
            <dt>{copy.serial}</dt>
            <dd>
              <code dir="ltr">{certificate.serialNumber}</code>
            </dd>
            <dt>{copy.status}</dt>
            <dd>{getPortalStatusLabel(locale, effectiveStatus)}</dd>
          </dl>
          <p>{copy.scopeNotice}</p>
          {valid && <p>{copy.printHint}</p>}
        </section>
      </div>
    </main>
  );
}
