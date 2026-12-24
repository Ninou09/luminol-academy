import { GoldWeave } from '../../../components/gold-weave';
import { notFound } from 'next/navigation';
import { ConsentControls } from '../../../components/public-analytics';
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
        <h1>{policy.title}</h1>
        <GoldWeave form="arc" />
        {policy.paragraphs.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
        {slug === 'cookies' &&
          process.env.NEXT_PUBLIC_ENABLE_VERCEL_ANALYTICS === '1' && (
            <ConsentControls locale={locale} />
          )}
        <p>
          <a
            href={
              slug === 'cookies'
                ? 'https://www.joradp.dz/FTP/jo-francais/2018/F2018034.pdf'
                : 'https://www.joradp.dz/FTP/jo-francais/2018/F2018028.pdf'
            }
          >
            {slug === 'cookies' ? 'Loi n° 18-07' : 'Loi n° 18-05'}
          </a>
        </p>
        <address>
          Luminol Academy · {officialAddress.street[locale]},{' '}
          {officialAddress.city[locale]}, {officialAddress.country[locale]}
          <br />
          <a href={`tel:${officialContacts.phone}`} dir="ltr">
            {officialContacts.phoneDisplay}
          </a>
          {' · '}
          <a href={`mailto:${officialContacts.email}`}>
            {officialContacts.email}
          </a>
        </address>
        <p>
          <a href={dataMailto(officialContacts.email, links.deletionSubject)}>
            {links.dataRequest}
          </a>
        </p>
      </main>
      <SiteFooter />
    </>
  );
}
