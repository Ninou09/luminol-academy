import { localizeHref } from '@luminol/localization';
import { ButtonLink } from '@luminol/ui';
import type { Metadata } from 'next';

import { SiteFooter, SiteHeader } from '../../components/site-shell';
import { getPortalHref, isPortalReady } from '../../lib/portal-link';
import { buildPublicMetadata } from '../../lib/public-metadata';
import { isLearnerDemoEnabled } from '../../lib/learner-demo';
import { getRequestLocale } from '../../lib/request-locale';
import styles from './page.module.css';

const copy = {
  en: {
    title: 'Your learning account',
    description: 'Find the right way to access the Luminol learner portal.',
    body: 'The learner portal is intended for your courses, session schedule, progress and certificates. It is separate from the academy staff workspace.',
    ready:
      'Choose sign in if you already have an account, or create one if you are new.',
    unavailable:
      'Public account registration is not yet available. The portal is being verified; please do not enter personal information or credentials in its test environment. You can still ask about programmes and enrolment through the academy.',
    status: 'Portal in preparation',
    signIn: 'Sign in',
    signUp: 'Create an account',
    contact: 'Contact the academy',
    programmes: 'Explore programmes',
    privacy: 'Privacy policy',
  },
  fr: {
    title: 'Votre espace apprenant',
    description: 'Trouvez comment accéder à votre espace apprenant Luminol.',
    body: 'Cet espace est destiné à vos cours, votre calendrier, votre progression et vos certificats. Il est distinct de l’espace du personnel de l’académie.',
    ready:
      'Connectez-vous si vous avez déjà un compte, ou créez-en un si vous êtes nouveau.',
    unavailable:
      'Les inscriptions au portail ne sont pas encore ouvertes au public. Le portail est en cours de vérification ; ne saisissez pas de données personnelles ni d’identifiants dans son environnement de test. Vous pouvez toutefois contacter l’académie à propos des programmes et des inscriptions.',
    status: 'Portail en préparation',
    signIn: 'Se connecter',
    signUp: 'Créer un compte',
    contact: 'Contacter l’académie',
    programmes: 'Découvrir les programmes',
    privacy: 'Politique de confidentialité',
  },
  ar: {
    title: 'مساحتك التعليمية',
    description: 'تعرّف على طريقة الوصول إلى فضاء المتعلّمين في لومينول.',
    body: 'هذا الفضاء مخصص لدوراتك ومواعيدك الدراسية وتقدّمك وشهاداتك، وهو منفصل عن مساحة عمل موظفي الأكاديمية.',
    ready:
      'سجّل الدخول إذا كان لديك حساب، أو أنشئ حسابًا إذا كنت متعلّمًا جديدًا.',
    unavailable:
      'التسجيل في الفضاء غير متاح للجمهور بعد. يجري التحقق من جاهزيته، لذا لا تُدخل بياناتك الشخصية أو معلومات الدخول في بيئة الاختبار. يمكنك التواصل مع الأكاديمية للاستفسار عن البرامج والتسجيل فيها.',
    status: 'الفضاء قيد الإعداد',
    signIn: 'تسجيل الدخول',
    signUp: 'إنشاء حساب',
    contact: 'تواصل مع الأكاديمية',
    programmes: 'استكشف البرامج',
    privacy: 'سياسة الخصوصية',
  },
} as const;

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getRequestLocale();
  return buildPublicMetadata(locale, '/account', copy[locale], {
    noindex: true,
  });
}

export default async function AccountEntryPage() {
  const locale = await getRequestLocale();
  const text = copy[locale];
  const ready = isPortalReady();
  const demo = isLearnerDemoEnabled();
  const demoLabel = {
    en: 'Explore demo account',
    fr: 'Essayer le compte de démonstration',
    ar: 'جرّب الحساب التجريبي',
  }[locale];

  return (
    <>
      <SiteHeader />
      <main id="main-content" tabIndex={-1} className={styles.page}>
        <section className={styles.card} aria-labelledby="account-entry-title">
          <p data-kicker className={styles.eyebrow}>
            Luminol Academy
          </p>
          <h1 id="account-entry-title">{text.title}</h1>
          <p>{text.body}</p>
          <div className={styles.notice}>
            {!ready && <h2>{text.status}</h2>}
            <p>{ready ? text.ready : text.unavailable}</p>
          </div>
          <div className={styles.actions}>
            {ready ? (
              <>
                <ButtonLink href={getPortalHref(locale, 'sign-in')} size="lg">
                  {text.signIn}
                </ButtonLink>
                <ButtonLink
                  href={getPortalHref(locale, 'sign-up')}
                  size="lg"
                  variant="secondary"
                >
                  {text.signUp}
                </ButtonLink>
              </>
            ) : (
              <ButtonLink href={localizeHref(locale, '/contact')} size="lg">
                {text.contact}
              </ButtonLink>
            )}
            {demo && (
              <ButtonLink
                href={localizeHref(locale, '/account/demo')}
                size="lg"
                variant="secondary"
              >
                {demoLabel}
              </ButtonLink>
            )}
            <ButtonLink
              href={localizeHref(locale, '/programmes')}
              size="lg"
              variant="secondary"
            >
              {text.programmes}
            </ButtonLink>
          </div>
          <a className={styles.privacy} href={localizeHref(locale, '/privacy')}>
            {text.privacy}
          </a>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
