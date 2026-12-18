import { ReadingShelf } from './reading-shelf';
import type { Locale } from '@luminol/localization';
import Link from 'next/link';

import { refreshPhotos } from '../lib/refresh-photos';
import { localizeProgrammeViewAction } from '../lib/programme-presentation';
import {
  getProgrammeSpotlightPresentation,
  selectSpotlightProgramme,
} from '../lib/programme-spotlight';
import { getPublicCopy } from '../lib/public-localization';
import { getPublicProgrammes, type PublicCmsProgramme } from '../lib/sanity';
import { getSchools } from '../lib/schools';
import { EditorialMedia } from './editorial-media';
import {
  getProgrammeCover,
  programmeCoverCredit,
} from '../lib/programme-covers';
import { illustrativePhotoCredit } from '../lib/people-photos';
import styles from './published-programme-spotlight.module.css';

export function ProgrammeSpotlight({
  locale,
  programme,
}: {
  locale: Locale;
  programme: PublicCmsProgramme;
}) {
  const copy = getPublicCopy(locale).programmes;
  const presentation = getProgrammeSpotlightPresentation(locale, programme);
  const { isWaitlist, asset, enquiryAction } = presentation;
  const isAct = programme.slug.current === 'acceptance-commitment-therapy-act';
  const cover = isAct
    ? refreshPhotos.act
    : !asset
      ? getProgrammeCover(programme.slug.current)
      : null;
  const actSummary = {
    en: 'Explore psychological flexibility and practise core ACT techniques in a course for psychology professionals and learners.',
    fr: 'Explorez la flexibilité psychologique et pratiquez les techniques clés de l’ACT dans une formation destinée aux professionnels et aux apprenants en psychologie.',
    ar: 'استكشف المرونة النفسية وتدرّب على تقنيات ACT الأساسية في تكوين موجّه إلى المهنيين والمتعلمين في علم النفس.',
  }[locale];

  return (
    <section
      className={styles.feature}
      aria-labelledby="home-programme-title"
      data-programme-spotlight
      data-programme-state={isWaitlist ? 'waitlist' : 'published'}
    >
      <div className={styles.content}>
        <div className={styles.meta}>
          <p className={styles.status}>{presentation.status}</p>
          <span>{getSchools(locale)[programme.school].name}</span>
        </div>
        <h2
          id="home-programme-title"
          className={styles.title}
          dir="auto"
          data-no-split
        >
          {presentation.title}
        </h2>
        <p className={styles.summary} dir="auto">
          {isAct ? actSummary : presentation.summary}
        </p>
        {presentation.details.length > 0 ? (
          <ul className={styles.details} aria-label={copy.detailsAria}>
            {presentation.details.map((detail, index) => (
              <li key={`${index}-${detail}`} dir="auto">
                {detail}
              </li>
            ))}
          </ul>
        ) : null}
        <div className={styles.actions}>
          <Link
            className={styles.primaryAction}
            href={presentation.programmeHref}
            aria-label={`${localizeProgrammeViewAction(locale)}: ${presentation.title}`}
            data-spotlight-view-action
          >
            {localizeProgrammeViewAction(locale)}
            <span aria-hidden="true">{locale === 'ar' ? '←' : '→'}</span>
          </Link>
          <Link
            className={styles.secondaryAction}
            href={presentation.contactHref}
            aria-label={`${enquiryAction}: ${presentation.title}`}
            data-spotlight-enquiry-action
          >
            {enquiryAction}
          </Link>
        </div>
      </div>
      <div className={styles.visual} data-spotlight-visual data-editorial-frame>
        <EditorialMedia
          school={programme.school}
          asset={
            cover
              ? {
                  src: cover.src,
                  alt: cover.alt[locale],
                  source: 'illustrative',
                  credit: isAct
                    ? illustrativePhotoCredit
                    : programmeCoverCredit,
                }
              : asset
          }
          className={styles.media}
          sizes="(max-width: 760px) 94vw, (max-width: 1320px) 46vw, 610px"
        />
      </div>
    </section>
  );
}

export async function PublishedProgrammeSpotlight({
  locale,
}: {
  locale: Locale;
}) {
  const programmes = await getPublicProgrammes();
  const programme = selectSpotlightProgramme(programmes);
  return (
    <>
      <ReadingShelf locale={locale} programmes={programmes} />
      {programme && (
        <ProgrammeSpotlight locale={locale} programme={programme} />
      )}
    </>
  );
}
