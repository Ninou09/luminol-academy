import { localizeHref, type Locale } from '@luminol/localization';
import { Wordmark } from '@luminol/ui';

import { getPortalRequestLocale } from '../lib/request-locale';
import { getWebsiteHref } from '../lib/website-url';
import {
  isStudentDemoEnabled,
  studentDemoCopy,
  studentDemoPath,
} from '../lib/student-demo';

const copy = {
  en: {
    eyebrow: 'Your Luminol space',
    signIn: 'Welcome back.',
    signUp: 'Begin your path.',
    lede: 'One calm place for your courses, sessions, progress and certificates.',
    points: [
      'Lessons and session schedule',
      'Progress you can see',
      'Verified certificates',
    ],
    back: 'Back to the website',
    help: 'Need help signing in? WhatsApp +213 553 14 02 93',
  },
  fr: {
    eyebrow: 'Votre espace Luminol',
    signIn: 'Bon retour.',
    signUp: 'Commencez votre parcours.',
    lede: 'Un seul endroit serein pour vos cours, séances, progrès et certificats.',
    points: [
      'Leçons et calendrier des séances',
      'Une progression visible',
      'Certificats vérifiés',
    ],
    back: 'Retour au site',
    help: 'Besoin d’aide pour vous connecter ? WhatsApp +213 553 14 02 93',
  },
  ar: {
    eyebrow: 'فضاؤك في لومينول',
    signIn: 'مرحباً بعودتك.',
    signUp: 'ابدأ مسارك.',
    lede: 'مكان هادئ واحد لدوراتك وجلساتك وتقدّمك وشهاداتك.',
    points: ['الدروس وجدول الجلسات', 'تقدّم واضح أمامك', 'شهادات موثّقة'],
    back: 'العودة إلى الموقع',
    help: 'تحتاج مساعدة في الدخول؟ واتساب ‎+213 553 14 02 93',
  },
} as const satisfies Record<
  Locale,
  {
    eyebrow: string;
    signIn: string;
    signUp: string;
    lede: string;
    points: readonly string[];
    back: string;
    help: string;
  }
>;

/** Clerk theme matched to the public website (night blue, gold, cyan). */
export const clerkAppearance = {
  variables: {
    colorPrimary: '#f3d48f',
    colorBackground: '#071a2b',
    colorText: '#f4f8fb',
    colorTextSecondary: '#b9cfdb',
    colorTextOnPrimaryBackground: '#061321',
    colorInputBackground: '#0b2236',
    colorInputText: '#f4f8fb',
    colorNeutral: '#d4e5ee',
    colorDanger: '#ff8a8a',
    borderRadius: '0.9rem',
    fontFamily: 'inherit',
  },
  elements: {
    rootBox: 'auth-clerk-root',
    cardBox: 'auth-clerk-card',
    card: 'auth-clerk-content',
    form: 'auth-clerk-fields',
    formFieldInput: { minHeight: '44px' },
    formButtonPrimary: { minHeight: '44px' },
    socialButtonsBlockButton: { minHeight: '44px' },
  },
} as const;

export async function AuthShell({
  mode,
  children,
}: {
  mode: 'signIn' | 'signUp';
  children: React.ReactNode;
}) {
  const locale = await getPortalRequestLocale();
  const text = copy[locale];
  const site = getWebsiteHref(locale);

  return (
    <main className="auth-page" data-auth-mode={mode}>
      <section
        className="auth-story"
        aria-labelledby="auth-title"
        data-media-source="luminol-illustrative-photo"
        data-media-license="Luminol Academy commissioned photography (AI-assisted)"
        data-media-crop="center-62"
      >
        <a className="auth-brand" href={site}>
          <Wordmark />
        </a>
        <div className="auth-story-body">
          <p className="auth-eyebrow">{text.eyebrow}</p>
          <h1 id="auth-title">{text[mode]}</h1>
          <p className="auth-lede">{text.lede}</p>
          <ul className="auth-points">
            {text.points.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
        </div>
        <a className="auth-back" href={site}>
          <span aria-hidden="true">{locale === 'ar' ? '→' : '←'}</span>{' '}
          {text.back}
        </a>
      </section>
      <section className="auth-form">
        {children}
        {isStudentDemoEnabled() ? (
          <a
            className="auth-demo-link"
            href={localizeHref(locale, studentDemoPath)}
          >
            {studentDemoCopy[locale].view}
          </a>
        ) : null}
        <a className="auth-help" href="https://wa.me/213553140293">
          {text.help}
        </a>
      </section>
    </main>
  );
}
