import {
  isNativeWaitlistOpen,
  nativeWaitlistEnabled,
  nativeProgrammeInterestEnabled,
} from '../../lib/native-waitlist.server';
import {
  nativeWaitlist,
  nativeWaitlistSlug,
  waitlistCopy,
  programmeInterestCopy,
  type ProgrammeInterestSource,
} from '../../lib/native-waitlist';
import {
  isProgrammeWaitlist,
  localizeProgrammePublicCopy,
} from '../../lib/programme-presentation';
import {
  getReviewedProgrammeOutline,
  shortTermProgramme,
} from '../../lib/reviewed-programme-outlines';
import { localizeHref } from '@luminol/localization';
import type { Metadata } from 'next';

import { buildPublicMetadata } from '../../lib/public-metadata';
import { publicSearch } from '../../lib/public-seo';
import Link from 'next/link';

import enquiryStyles from '../../components/compact-enquiry.module.css';
import { EnquiryForm } from '../../components/enquiry-form';
import { SiteFooter, SiteHeader } from '../../components/site-shell';
import { getPsychologyContactPathDescription } from '../../lib/contact-paths';
import { getProgrammeEnquiryDefaults } from '../../lib/programme-enquiry';
import {
  getPublicProgrammeBySlug,
  isPublicProgrammeSlug,
} from '../../lib/programme-detail';
import { getPublicCopy } from '../../lib/public-localization';
import { getPublicEvents } from '../../lib/public-events';
import { getRequestLocale } from '../../lib/request-locale';
import { getSchools } from '../../lib/schools';
import styles from './page.module.css';
import { GlassIcon, type GlassIconName } from '../../components/glass-icon';
import { FaqSection } from '../../components/faq-section';
import { PhotoCard } from '../../components/live-photo';
import { AddressCard } from '../../components/address-card';
import { ContactCards } from '../../components/contact-cards';
import { SocialIcons } from '../../components/social-icons';
import {
  channelCopy,
  contactLabels,
  followCopy,
  getBookingHref,
  openingHours,
  getWhatsAppHref,
} from '../../lib/contact-channels';
import { contactFaq } from '../../lib/faq';
import { reviewedPhotos } from '../../lib/reviewed-photos';
import { homePhotos } from '../../lib/home-photos';
const pathPhotos = {
  psychology: homePhotos.schools.psychology,
  languages: homePhotos.schools.languages,
  training: homePhotos.schools.training,
};
import { privacyPolicy } from '../../lib/privacy-policy';
import Image from 'next/image';

type ContactPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getRequestLocale();
  return buildPublicMetadata(
    locale,
    '/contact',
    publicSearch['/contact'][locale],
  );
}

const stepIcons: GlassIconName[] = [
  'step-recorded',
  'step-review',
  'step-reply',
];

export default async function ContactPage({ searchParams }: ContactPageProps) {
  const [locale, params] = await Promise.all([
    getRequestLocale(),
    searchParams,
  ]);
  const publicCopy = getPublicCopy(locale);
  const copy = publicCopy.contact;
  const schools = getSchools(locale);
  const psychologyPathDescription = getPsychologyContactPathDescription(locale);
  const waitlistRequested = params.waitlist === nativeWaitlistSlug;
  const rawProgramme = waitlistRequested ? undefined : params.programme;
  const programmeSlug =
    typeof rawProgramme === 'string' && isPublicProgrammeSlug(rawProgramme)
      ? rawProgramme
      : null;
  const compactProgramme = params.intake === 'programme' && !waitlistRequested;
  const programmeSource: ProgrammeInterestSource =
    params.source === 'reviewed-outline'
      ? 'reviewed-outline'
      : 'published-programme';
  const reviewedOutline =
    compactProgramme &&
    programmeSource === 'reviewed-outline' &&
    programmeSlug &&
    !isProgrammeWaitlist(programmeSlug)
      ? programmeSlug === shortTermProgramme.slug
        ? shortTermProgramme
        : getReviewedProgrammeOutline(programmeSlug)
      : null;
  const programme =
    programmeSlug &&
    !(compactProgramme && programmeSource === 'reviewed-outline')
      ? await getPublicProgrammeBySlug(programmeSlug)
      : null;
  const compactTitle =
    reviewedOutline?.title[locale] ??
    (programme && localizeProgrammePublicCopy(locale, programme).title);
  const compactWaitlist =
    compactProgramme &&
    programmeSource === 'published-programme' &&
    Boolean(programme && isProgrammeWaitlist(programme.slug.current));
  const compactCopy = programmeInterestCopy[locale];
  const compactReady =
    !compactProgramme ||
    (Boolean(compactTitle) && nativeProgrammeInterestEnabled());
  const waitlist = waitlistRequested ? waitlistCopy[locale] : null;
  const waitlistReady =
    !waitlist ||
    (nativeWaitlistEnabled() &&
      (await getPublicEvents()).some(isNativeWaitlistOpen));
  const actContact =
    programme?.slug.current === 'acceptance-commitment-therapy-act'
      ? {
          en: {
            title: 'Join the ACT training waitlist',
            intro:
              'Leave your contact details so the academy can let you know when the next session is confirmed.',
            action: 'Go to the form',
          },
          fr: {
            title: 'Rejoindre la liste d’attente pour la formation ACT',
            intro:
              'Laissez vos coordonnées pour être informé lorsque la prochaine session sera confirmée.',
            action: 'Accéder au formulaire',
          },
          ar: {
            title: 'الانضمام إلى قائمة انتظار تكوين ACT',
            intro:
              'اترك بيانات التواصل لتخبرك الأكاديمية عند تأكيد موعد الدورة القادمة.',
            action: 'انتقل إلى النموذج',
          },
        }[locale]
      : null;
  const enquiryDefaults = programme
    ? getProgrammeEnquiryDefaults(locale, {
        ...programme,
        title: localizeProgrammePublicCopy(locale, programme).title,
      })
    : null;
  const contactPaths = [
    {
      school: schools.psychology,
      description: psychologyPathDescription,
      href: localizeHref(locale, '/consultations'),
      tone: styles.psychology ?? '',
    },
    {
      school: schools.languages,
      description: copy.pathDescriptions.languages,
      href: localizeHref(locale, `/schools/${schools.languages.slug}`),
      tone: styles.languages ?? '',
    },
    {
      school: schools.training,
      description: copy.pathDescriptions.training,
      href: localizeHref(locale, `/schools/${schools.training.slug}`),
      tone: styles.training ?? '',
    },
  ] as const;

  const channels = channelCopy[locale];
  const whatsappHref = getWhatsAppHref(channels.whatsappMessage);
  const bookingHref = getBookingHref();

  return (
    <>
      <SiteHeader locationPathname="/contact" />
      <main
        data-edition="contact"
        id="main-content"
        tabIndex={-1}
        className={styles.page}
        data-editorial-surface
        data-act-contact={actContact ? true : undefined}
      >
        <section
          className={styles.hero}
          aria-labelledby="contact-hero-title"
          data-contact-hero
        >
          <div className={styles.heroCopy} data-reveal>
            <p data-kicker className={styles.eyebrow}>
              {copy.eyebrow}
            </p>
            <h1 id="contact-hero-title" data-editorial-heading="hero">
              {waitlist?.title ??
                (compactProgramme
                  ? compactWaitlist
                    ? compactCopy.waitlistTitle
                    : compactCopy.title
                  : undefined) ??
                actContact?.title ??
                copy.heroTitle}
            </h1>
            <p className={styles.heroBody}>
              {waitlist?.intro ??
                (compactProgramme
                  ? compactWaitlist
                    ? compactCopy.waitlistIntro
                    : compactCopy.intro
                  : undefined) ??
                actContact?.intro ??
                copy.heroBody}
            </p>
            <div className={styles.heroActions}>
              <a
                className={styles.primaryChip}
                data-editorial-primary
                href="#contact-form"
              >
                {waitlist?.action ?? actContact?.action ?? channels.write}{' '}
                <span aria-hidden="true">↓</span>
              </a>
              {!waitlist && !actContact && bookingHref ? (
                <a
                  className={styles.chip}
                  href={bookingHref}
                  target="_blank"
                  rel="noopener"
                >
                  {channels.book}{' '}
                  <span className="external-arrow" aria-hidden="true" />
                </a>
              ) : null}
              {!waitlist && !actContact && whatsappHref ? (
                <a
                  className={styles.chip}
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener"
                  aria-label={channels.whatsappAria}
                >
                  {channels.whatsapp}{' '}
                  <span className="external-arrow" aria-hidden="true" />
                </a>
              ) : null}
            </div>
          </div>
          <PhotoCard
            sizes="(max-width: 900px) 94vw, 46vw"
            className={styles.heroStack}
            locale={locale}
            photo={reviewedPhotos.reception}
            priority
            caption
          />
        </section>

        <section
          id="contact-form"
          className={styles.enquirySection}
          aria-labelledby="contact-next-title"
        >
          <div
            className={`${styles.formSurface} ${enquiryStyles.compact}`}
            data-contact-form
          >
            {(programme || reviewedOutline) && (
              <p className={styles.selectedProgramme}>
                {
                  {
                    en: 'Selected programme',
                    fr: 'Programme sélectionné',
                    ar: 'البرنامج المختار',
                  }[locale]
                }
                {' · '}
                <strong dir="auto">{compactTitle}</strong>
              </p>
            )}
            {programmeSlug && !programme && !compactProgramme && (
              <p role="status">
                {
                  {
                    ar: 'سنتحقق من توفر البرنامج عند إرسال طلبك.',
                    fr: 'La disponibilité de cette formation sera vérifiée à l’envoi.',
                    en: 'We will check this programme’s availability when you submit.',
                  }[locale]
                }{' '}
                <bdi>{programmeSlug}</bdi>
              </p>
            )}
            {waitlist && !waitlistReady && (
              <div data-native-waitlist-unavailable>
                <a
                  className={styles.primaryChip}
                  href="https://tally.so/r/Ek9gVA"
                >
                  {waitlist.external}
                </a>
              </div>
            )}
            {compactProgramme && !compactTitle && (
              <div role="status">
                <p>{compactCopy.unavailable}</p>
                <a href="#contact-direct-title">{compactCopy.contact}</a>
              </div>
            )}
            {(!compactProgramme || Boolean(compactTitle)) && (
              <EnquiryForm
                locale={locale}
                copy={publicCopy.form}
                nativeWaitlist={Boolean(waitlist)}
                readOnlyPreview={!waitlistReady || !compactReady}
                programmeInterest={
                  compactProgramme ? programmeSource : undefined
                }
                programmeIntent={compactWaitlist ? 'waitlist' : 'interest'}
                initialSchool={
                  (waitlist ? nativeWaitlist.school : undefined) ??
                  (reviewedOutline
                    ? reviewedOutline.slug === shortTermProgramme.slug
                      ? 'TRAINING'
                      : 'PSYCHOLOGY'
                    : undefined) ??
                  enquiryDefaults?.school ??
                  (params.school === 'languages'
                    ? 'LANGUAGES'
                    : params.school === 'psychology'
                      ? 'PSYCHOLOGY'
                      : params.school === 'training'
                        ? 'TRAINING'
                        : undefined)
                }
                initialMessage={
                  compactProgramme ? undefined : enquiryDefaults?.message
                }
                showInitialMessage={
                  !programme && !waitlist && !compactProgramme
                }
                initialProgrammeSlug={
                  waitlist ? undefined : (programmeSlug ?? undefined)
                }
              />
            )}
          </div>
          <div className={styles.enquiryContext} data-reveal>
            <p className={`${styles.eyebrow} ${styles.eyebrowLight}`}>
              {copy.nextEyebrow}
            </p>
            <h2 id="contact-next-title">{copy.nextTitle}</h2>
            <ol className={styles.timeline}>
              {copy.steps.map((step, index) => (
                <li key={step}>
                  <GlassIcon
                    name={stepIcons[index % stepIcons.length]!}
                    size="sm"
                    delay={index}
                  />
                  {step}
                </li>
              ))}
            </ol>
            <p className={styles.privacyNote}>
              {copy.privacyNote}{' '}
              <Link href={localizeHref(locale, '/privacy')}>
                {privacyPolicy[locale].linkLabel}
              </Link>
            </p>
          </div>
        </section>

        <section
          className={styles.explore}
          aria-labelledby="contact-paths-title"
        >
          <div className={styles.exploreInner}>
            <div className={styles.pathsHeading} data-reveal>
              <h2 id="contact-paths-title" data-editorial-heading="section">
                {copy.exploreEyebrow}
              </h2>
              <p>
                {
                  {
                    en: 'See what each school offers before you choose a direction.',
                    fr: 'Découvrez ce que propose chaque école pour choisir votre parcours.',
                    ar: 'تعرّف على ما تقدّمه كل مدرسة لاختيار المسار الأنسب لك.',
                  }[locale]
                }
              </p>
            </div>
            <div className={styles.pathGrid}>
              {contactPaths.map((path) => (
                <Link
                  className={`${styles.pathCard} ${path.tone}`}
                  href={path.href}
                  key={path.school.slug}
                  aria-labelledby={`contact-path-${path.school.slug}-title contact-path-${path.school.slug}-description`}
                  data-reveal
                  data-contact-path={path.school.slug}
                >
                  <span className={styles.pathPhoto}>
                    <Image
                      src={pathPhotos[path.school.slug].src}
                      alt={pathPhotos[path.school.slug].alt[locale]}
                      fill
                      sizes="(max-width: 900px) 100vw, 30vw"
                    />
                  </span>
                  <span className={styles.pathBody}>
                    <h3 id={`contact-path-${path.school.slug}-title`}>
                      {path.school.name}
                    </h3>{' '}
                    <p id={`contact-path-${path.school.slug}-description`}>
                      {path.description}
                    </p>
                    <b aria-hidden="true">{locale === 'ar' ? '←' : '→'}</b>
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section
          className={styles.direct}
          aria-labelledby="contact-direct-title"
        >
          <div className={styles.directHeading} data-reveal>
            <h2 id="contact-direct-title" data-editorial-heading="section">
              {contactLabels[locale].title}
            </h2>
            <p>
              {
                {
                  en: 'Ask a question or plan your visit to the academy in Blida.',
                  fr: 'Posez une question ou préparez votre visite à l’académie de Blida.',
                  ar: 'اطرح سؤالًا أو خطّط لزيارة الأكاديمية في البليدة.',
                }[locale]
              }
            </p>
          </div>
          <ContactCards locale={locale} />
          <AddressCard locale={locale} />
          <div className={styles.hoursBand}>
            <div>
              <p data-kicker className={styles.eyebrow}>
                {openingHours.title[locale]}
              </p>
              <p className={styles.hoursValue}>
                <time>{openingHours.label[locale]}</time>
              </p>
              <p className={styles.hoursNote}>{openingHours.note[locale]}</p>
            </div>
            <div className={styles.hoursSocial}>
              <p>{followCopy[locale]}</p>
              <SocialIcons
                className={styles.socials}
                label={followCopy[locale]}
              />
            </div>
          </div>
        </section>

        <FaqSection copy={contactFaq[locale]} id="contact-faq" />
      </main>
      <SiteFooter />
    </>
  );
}
