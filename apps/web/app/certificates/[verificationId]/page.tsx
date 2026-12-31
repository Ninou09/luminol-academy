import { GoldWeave } from '../../../components/gold-weave';
import { formatLocalizedDate } from '@luminol/localization';
import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';

import { SiteFooter, SiteHeader } from '../../../components/site-shell';
import {
  enforceCertificateVerificationLimit,
  getPublicCertificate,
} from '../../../lib/certificate.server';
import { getPublicCopy } from '../../../lib/public-localization';
import { getRequestLocale } from '../../../lib/request-locale';
import styles from './verification.module.css';
import { GlassIcon } from '../../../components/glass-icon';
import { PhotoBand } from '../../../components/live-photo';
import { peoplePhotos } from '../../../lib/people-photos';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getRequestLocale();
  const copy = getPublicCopy(locale).certificate;

  return {
    title: copy.title,
    description: copy.description,
    robots: { index: false, follow: false },
  };
}

export default async function CertificateVerificationPage({
  params,
}: {
  params: Promise<{ verificationId: string }>;
}) {
  const { verificationId } = await params;
  const locale = await getRequestLocale();
  const copy = getPublicCopy(locale).certificate;
  const requestHeaders = await headers();
  try {
    await enforceCertificateVerificationLimit(requestHeaders);
  } catch {
    notFound();
  }

  const certificate = await getPublicCertificate(verificationId);
  if (
    !certificate ||
    !(certificate.recipientNameSnapshot ?? certificate.recipientName)
  ) {
    notFound();
  }

  const valid = certificate.status === 'ACTIVE' && !certificate.revokedAt;

  return (
    <>
      <SiteHeader />
      <main
        data-edition="certificates-verificationId"
        id="main-content"
        tabIndex={-1}
        className={styles.page}
      >
        <section
          className={styles.intro}
          aria-labelledby="certificate-verification-title"
        >
          <p>{copy.eyebrow}</p>
          <h1 id="certificate-verification-title">
            {valid ? copy.verifiedTitle : copy.revokedTitle}
          </h1>
          <GoldWeave form="arc" />
          <p>{copy.registryBody}</p>
        </section>

        {valid ? (
          <PhotoBand
            photo={peoplePhotos.certificatePhoto}
            locale={locale}
            reveal="curtain"
            className={styles.photoBand}
          />
        ) : null}

        <section
          className={styles.certificate}
          aria-labelledby="certificate-title"
        >
          {valid ? (
            <div className={styles.seal} aria-hidden="true">
              <GlassIcon name="certificate-seal" size="md" />L
            </div>
          ) : null}
          <div className={styles.heading}>
            <span dir="auto">{certificate.issuerNameSnapshot}</span>
            <p className={valid ? styles.valid : styles.revoked}>
              {valid ? copy.validCredential : copy.revokedCredential}
            </p>
          </div>
          {!valid && <p className={styles.notice}>{copy.revokedNotice}</p>}
          <div className={styles.statement}>
            {valid && <p>{copy.certifies}</p>}
            <h2 id="certificate-title" dir="auto">
              {certificate.recipientNameSnapshot ?? certificate.recipientName}
            </h2>
            {valid && <p>{copy.completed}</p>}
            <h3 dir="auto">{certificate.courseTitleSnapshot}</h3>
          </div>
          <dl className={styles.details}>
            <div>
              <dt>{copy.issued}</dt>
              <dd>
                {formatLocalizedDate(certificate.issuedAt, locale, {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                })}
              </dd>
            </div>
            <div>
              <dt>{copy.status}</dt>
              <dd>{valid ? copy.verified : copy.revoked}</dd>
            </div>
            <div>
              <dt>{copy.serial}</dt>
              <dd>
                <code dir="ltr">{certificate.serialNumber}</code>
              </dd>
            </div>
          </dl>
          <p>{copy.scopeNotice}</p>
        </section>

        <aside
          className={styles.privacy}
          aria-labelledby="certificate-privacy-title"
        >
          <strong id="certificate-privacy-title">{copy.privacyTitle}</strong>
          <p>{copy.privacyBody}</p>
        </aside>
      </main>
      <SiteFooter />
    </>
  );
}
