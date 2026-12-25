import { localizeHref } from '@luminol/localization';
import { ButtonLink } from '@luminol/ui';
import type { Metadata } from 'next';

import { buildPublicMetadata } from '../../lib/public-metadata';
import { publicSearch } from '../../lib/public-seo';
import Image from 'next/image';

import { SiteFooter, SiteHeader } from '../../components/site-shell';
import { approachCopy } from '../../lib/approach';
import {
  illustrativePhotoCredit,
  type PeoplePhoto,
} from '../../lib/people-photos';
import { brandSeries } from '../../lib/brand-series-photos';
import { getRequestLocale } from '../../lib/request-locale';
import styles from './page.module.css';

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getRequestLocale();
  return buildPublicMetadata(
    locale,
    '/approach',
    publicSearch['/approach'][locale],
  );
}

const stepPhotos: Record<string, PeoplePhoto | undefined> = {
  share: brandSeries.share,
  listen: brandSeries.listen,
  pathway: brandSeries.pathway,
  practice: brandSeries.practice,
  progress: brandSeries.progress,
};

export default async function ApproachPage() {
  const locale = await getRequestLocale();
  const copy = approachCopy[locale];

  return (
    <>
      <SiteHeader locationPathname="/approach" />
      <main
        data-edition="approach"
        id="main-content"
        tabIndex={-1}
        className={styles.page}
      >
        <section className={styles.hero} aria-labelledby="approach-title">
          <p data-kicker>{copy.eyebrow}</p>
          <h1 id="approach-title" data-editorial-heading="hero">
            {publicSearch['/approach'][locale].heading}
          </h1>
          <p className={styles.lede}>{copy.heroBody}</p>
          <a className={styles.hint} href="#approach-step-share">
            <span />
            {copy.scrollHint}
          </a>
        </section>

        <ol className={styles.journey}>
          {copy.steps.map((step, index) => (
            <li
              key={step.key}
              className={styles.step}
              aria-labelledby={`approach-step-${step.key}`}
            >
              <span className={styles.node} aria-hidden="true">
                {String(index + 1).padStart(2, '0')}
              </span>
              <div className={styles.stepCard}>
                <div data-reveal className={styles.stepText}>
                  <p className={styles.stepLabel}>{step.label}</p>
                  <h2 id={`approach-step-${step.key}`}>{step.title}</h2>
                  <p>{step.body}</p>
                  <ul>
                    {step.points.map((point) => (
                      <li key={point}>{point}</li>
                    ))}
                  </ul>
                </div>
                <div
                  data-reveal
                  className={styles.stepVisual}
                  data-media-source={illustrativePhotoCredit.source}
                  data-media-license={illustrativePhotoCredit.license}
                >
                  <Image
                    className={styles.stepPhoto}
                    src={stepPhotos[step.key]?.src ?? brandSeries.progress.src}
                    alt={
                      stepPhotos[step.key]?.alt[locale] ??
                      brandSeries.progress.alt[locale]
                    }
                    fill
                    sizes="(max-width: 900px) 100vw, 40vw"
                    quality={90}
                  />
                </div>
              </div>
            </li>
          ))}
        </ol>

        <section
          data-reveal
          className={styles.cta}
          aria-labelledby="approach-cta-title"
        >
          <p data-kicker>{copy.ctaEyebrow}</p>
          <h2 id="approach-cta-title">{copy.ctaTitle}</h2>
          <p>{copy.ctaBody}</p>
          <div className={styles.ctaActions}>
            <ButtonLink
              href={localizeHref(locale, '/schools#school-quiz')}
              size="lg"
            >
              {copy.ctaQuiz}{' '}
              <span aria-hidden="true">{locale === 'ar' ? '←' : '→'}</span>
            </ButtonLink>
            <ButtonLink
              href={localizeHref(locale, '/contact')}
              size="lg"
              variant="secondary"
            >
              {copy.ctaContact}
            </ButtonLink>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
