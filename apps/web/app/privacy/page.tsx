import { localizeHref } from '@luminol/localization';
import { ButtonLink } from '@luminol/ui';
import type { Metadata } from 'next';

import { buildPublicMetadata } from '../../lib/public-metadata';
import { publicSearch } from '../../lib/public-seo';
import Image from 'next/image';

import { SiteFooter, SiteHeader } from '../../components/site-shell';
import { illustrativePhotoCredit } from '../../lib/people-photos';
import { privacyPolicy } from '../../lib/privacy-policy';
import { getPolicyLinks } from '../../lib/policy-navigation';
import { getRequestLocale } from '../../lib/request-locale';
import styles from './page.module.css';

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getRequestLocale();
  return buildPublicMetadata(
    locale,
    '/privacy',
    publicSearch['/privacy'][locale],
  );
}

export default async function PrivacyPage() {
  const locale = await getRequestLocale();
  const copy = privacyPolicy[locale];

  return (
    <>
      <SiteHeader locationPathname="/privacy" />
      <main
        data-edition="privacy"
        id="main-content"
        tabIndex={-1}
        className={styles.page}
      >
        <section
          className={styles.hero}
          aria-labelledby="privacy-title"
          data-media-source={illustrativePhotoCredit.source}
          data-media-license={illustrativePhotoCredit.license}
          data-media-crop="center-center"
        >
          <Image
            className={styles.heroPhoto}
            src="/media/brand-series/privacy-confidentiality.webp"
            alt=""
            fill
            priority
            sizes="(max-width: 640px) 170vw, 100vw"
            quality={90}
            aria-hidden="true"
          />
          <p data-kicker className={styles.eyebrow}>
            {copy.eyebrow}
          </p>
          <h1 id="privacy-title" data-editorial-heading="hero">
            {copy.heroTitle}
          </h1>
          <p className={styles.lede}>{copy.heroBody}</p>
          <p className={styles.updated}>
            {copy.updatedLabel}:{' '}
            <time dateTime="2026-12-30">{copy.updated}</time>
          </p>
        </section>

        <div className={styles.layout}>
          <div className={styles.contentsRail}>
            <nav className={styles.contents} aria-label={copy.contentsLabel}>
              <p>{copy.contentsLabel}</p>
              <ol>
                {copy.sections.map((section) => (
                  <li key={section.id}>
                    <a href={`#${section.id}`}>{section.title}</a>
                  </li>
                ))}
              </ol>
            </nav>
          </div>
          <div className={styles.sections}>
            {copy.sections.map((section, index) => (
              <section
                key={section.id}
                id={section.id}
                className={styles.section}
                aria-labelledby={`${section.id}-title`}
                data-reveal
              >
                <span className={styles.number} aria-hidden="true">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <h2 id={`${section.id}-title`}>{section.title}</h2>
                {section.body.map((paragraph) => (
                  <p key={paragraph.slice(0, 32)}>{paragraph}</p>
                ))}
                {section.id === 'assistant' && (
                  <a
                    href="https://privacy.claude.com/en/articles/7996866-how-long-do-you-store-my-organization-s-data"
                    rel="noopener noreferrer"
                  >
                    {
                      {
                        en: 'External AI provider’s published API retention information',
                        fr: 'Informations publiées sur la conservation des données par le fournisseur IA externe',
                        ar: 'معلومات الاحتفاظ المنشورة لدى مزود الذكاء الاصطناعي الخارجي',
                      }[locale]
                    }
                  </a>
                )}
                {section.id === 'rights' && (
                  <a
                    href="https://plaintes.anpdp.dz/"
                    rel="noopener noreferrer"
                  >
                    {
                      {
                        en: 'Contact the ANPDP complaints service',
                        fr: 'Service de réclamations de l’ANPDP',
                        ar: 'خدمة شكاوى السلطة الوطنية لحماية المعطيات',
                      }[locale]
                    }
                  </a>
                )}
                {section.id === 'cookies' && (
                  <a
                    href={localizeHref(
                      locale,
                      '/legal/cookies#cookie-preferences',
                    )}
                  >
                    {
                      getPolicyLinks(locale).find(
                        (item) => item.id === 'cookies',
                      )?.title
                    }
                  </a>
                )}
              </section>
            ))}
            <ButtonLink href={localizeHref(locale, '/contact')} size="lg">
              {copy.contactCta}{' '}
              <span aria-hidden="true">{locale === 'ar' ? '←' : '→'}</span>
            </ButtonLink>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
