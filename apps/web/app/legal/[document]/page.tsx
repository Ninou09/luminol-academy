import Link from 'next/link';
import { getPolicyLinks, policyUi } from '../../../lib/policy-navigation';
import { notFound } from 'next/navigation';
import {
  ConsentControls,
  CookiePreferencesButton,
} from '../../../components/public-analytics';
import { SiteFooter, SiteHeader } from '../../../components/site-shell';
import {
  officialAddress,
  officialContacts,
} from '../../../lib/contact-channels';
import {
  legalDocuments,
  publicLegal,
  dataMailto,
} from '../../../lib/public-legal';
import { getRequestLocale } from '../../../lib/request-locale';
import { buildPublicMetadata } from '../../../lib/public-metadata';
import styles from './page.module.css';

type Props = { params: Promise<{ document: string }> };
async function getDocument(params: Props['params']) {
  const { document } = await params;
  const slug = legalDocuments.find((entry) => entry === document);
  if (!slug) notFound();
  const locale = await getRequestLocale();
  return { slug, locale, policy: publicLegal[locale].documents[slug] };
}

export async function generateMetadata({ params }: Props) {
  const { slug, locale, policy } = await getDocument(params);
  return buildPublicMetadata(locale, `/legal/${slug}`, {
    title: policy.title,
    description: policy.paragraphs[0] ?? policy.title,
  });
}

export default async function LegalPage({ params }: Props) {
  const { slug, locale, policy } = await getDocument(params);
  const links = publicLegal[locale];
  const ui = policyUi[locale];
  return (
    <>
      <SiteHeader
        locationDetail={[{ href: `/legal/${slug}`, label: policy.title }]}
      />
      <main
        data-edition="legal-document"
        id="main-content"
        tabIndex={-1}
        className={styles.document}
      >
        <div className={styles.wrap}>
          <div className={styles.masthead}>
            <p className={styles.eyebrow}>{ui.directory}</p>
            <h1 id="policy-title">{policy.title}</h1>
          </div>
          <div className={styles.layout}>
            <article className={styles.paper} aria-labelledby="policy-title">
              <div className={styles.prose}>
                {policy.paragraphs.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </div>
              {slug === 'cookies' && (
                <div className={styles.preferences} id="cookie-preferences">
                  {process.env.NEXT_PUBLIC_ENABLE_VERCEL_ANALYTICS === '1' ? (
                    <ConsentControls locale={locale} />
                  ) : (
                    <CookiePreferencesButton locale={locale} />
                  )}
                </div>
              )}
              <p className={styles.reference}>
                <span>{ui.reference}</span>
                <a
                  lang="fr"
                  dir="ltr"
                  href={
                    slug === 'cookies'
                      ? 'https://www.joradp.dz/FTP/jo-francais/2018/F2018034.pdf'
                      : 'https://www.joradp.dz/FTP/jo-francais/2018/F2018028.pdf'
                  }
                >
                  {slug === 'cookies' ? 'Loi n° 18-07' : 'Loi n° 18-05'}
                </a>
              </p>
            </article>
            <div className={styles.rail}>
              <nav
                className={styles.directory}
                aria-labelledby="policy-directory"
              >
                <h2 id="policy-directory">{ui.directory}</h2>
                <ul>
                  {getPolicyLinks(locale).map((item) => (
                    <li key={item.id}>
                      <Link
                        href={item.href}
                        aria-current={item.id === slug ? 'page' : undefined}
                      >
                        {item.title}
                        <span aria-hidden="true">
                          {item.id === slug ? '●' : locale === 'ar' ? '←' : '→'}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
              <section
                className={styles.contact}
                aria-labelledby="policy-contact"
              >
                <h2 id="policy-contact">{ui.contact}</h2>
                <address>
                  <span>
                    <bdi>Luminol Academy</bdi> ·{' '}
                    {officialAddress.street[locale]},{' '}
                    {officialAddress.city[locale]},{' '}
                    {officialAddress.country[locale]}
                  </span>
                  <a href={`tel:${officialContacts.phone}`} dir="ltr">
                    {officialContacts.phoneDisplay}
                  </a>
                  <a href={`mailto:${officialContacts.email}`} dir="ltr">
                    {officialContacts.email}
                  </a>
                </address>
                <a
                  className={styles.request}
                  href={dataMailto(
                    officialContacts.email,
                    links.deletionSubject,
                  )}
                >
                  {links.dataRequest}
                </a>
              </section>
            </div>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
