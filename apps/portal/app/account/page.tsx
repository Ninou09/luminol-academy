import { requireUser } from '@luminol/auth';
import { db, getLearnerPointsBalance } from '@luminol/database';
import {
  formatLocalizedDate,
  formatLocalizedNumber,
  localizeHref,
  type Locale,
} from '@luminol/localization';
import Link from 'next/link';

import { PortalPrivacyLinks } from '../../components/portal-privacy-links';
import { PortalHeader } from '../../components/portal-header';
import { PortalThemeToggle } from '../../components/portal-theme';
import { AccountProfile } from '../../components/account-profile';
import {
  getPortalCopy,
  getPortalStatusLabel,
} from '../../lib/portal-localization';
import { getPortalArrow } from '../../lib/portal-direction';
import { getPortalRequestLocale } from '../../lib/request-locale';

const accountExtras = {
  en: {
    back: 'Back to dashboard',
    learner: 'Learner',
    active: 'Active',
    status: 'Account status',
    synchronized:
      'Your protected identity is synchronized with the Luminol database.',
    profile: 'Profile details',
    identityChanges:
      'Manage your name, profile photo, email and security through the protected account panel below.',
    manage: 'Manage profile and security',
    preference: 'Preferences',
    notificationSettings: 'Notification and email preferences',
    appearanceBody: 'Your appearance is saved in this browser.',
    primaryEmail: 'Primary synchronized email address.',
    points: 'Luminol Points',
    pointsAvailable: 'Available points',
    pointsExplanation:
      'Internal learning rewards. Points are not money or a cash balance.',
    pointsReview: 'Your points balance is being reviewed.',
    access: 'Access',
    rolesBody: 'Roles currently assigned to this account.',
    lastSignIn: 'Last sign-in',
    notRecorded: 'Not recorded yet',
    lastSignInBody:
      'Latest sign-in timestamp received from the protected identity provider.',
    footer: 'Learning with lasting impact',
  },
  fr: {
    back: 'Retour au tableau de bord',
    learner: 'Apprenant',
    active: 'Actif',
    status: 'Statut du compte',
    synchronized:
      'Votre identité protégée est synchronisée avec la base de données Luminol.',
    profile: 'Détails du profil',
    identityChanges:
      'Gérez votre nom, votre photo, votre e-mail et votre sécurité dans le panneau de compte protégé ci-dessous.',
    manage: 'Gérer le profil et la sécurité',
    preference: 'Préférences',
    notificationSettings: 'Préférences de notifications et d’e-mail',
    appearanceBody: 'Votre apparence est mémorisée dans ce navigateur.',
    primaryEmail: 'Adresse e-mail principale synchronisée.',
    points: 'Points Luminol',
    pointsAvailable: 'Points disponibles',
    pointsExplanation:
      'Récompenses internes de formation. Ces points ne sont pas de l’argent.',
    pointsReview: 'Votre solde de points est en cours de vérification.',
    access: 'Accès',
    rolesBody: 'Rôles actuellement attribués à ce compte.',
    lastSignIn: 'Dernière connexion',
    notRecorded: 'Pas encore enregistrée',
    lastSignInBody:
      'Dernière date de connexion reçue du fournisseur d’identité protégé.',
    footer: 'Un apprentissage qui laisse une trace durable',
  },
  ar: {
    back: 'العودة إلى لوحة التعلّم',
    learner: 'متعلّم',
    active: 'نشط',
    status: 'حالة الحساب',
    synchronized: 'هويتك المحمية متزامنة مع قاعدة بيانات لومينول.',
    profile: 'تفاصيل الملف',
    identityChanges:
      'أدر اسمك وصورة الملف وبريدك وأمان حسابك من خلال لوحة الحساب المحمية أدناه.',
    manage: 'إدارة الملف والأمان',
    preference: 'التفضيلات',
    notificationSettings: 'تفضيلات الإشعارات والبريد الإلكتروني',
    appearanceBody: 'يُحفظ المظهر في هذا المتصفح.',
    primaryEmail: 'البريد الإلكتروني الأساسي المتزامن.',
    points: 'نقاط لومينول',
    pointsAvailable: 'النقاط المتاحة',
    pointsExplanation:
      'مكافآت تعليمية داخلية. النقاط ليست أموالاً أو رصيداً نقدياً.',
    pointsReview: 'رصيد نقاطك قيد المراجعة.',
    access: 'الوصول',
    rolesBody: 'الأدوار المعيّنة حالياً لهذا الحساب.',
    lastSignIn: 'آخر تسجيل دخول',
    notRecorded: 'لم يُسجّل بعد',
    lastSignInBody: 'آخر وقت لتسجيل الدخول وصل من مزوّد الهوية المحمي.',
    footer: 'للتعلّم أثرٌ يدوم',
  },
} as const satisfies Record<Locale, Record<string, string>>;

export default async function AccountPage() {
  const user = await requireUser();
  const locale = await getPortalRequestLocale();
  const copy = getPortalCopy(locale).account;
  const extras = accountExtras[locale];
  const name =
    [user.firstName, user.lastName].filter(Boolean).join(' ') || extras.learner;
  const roles = user.roles.map(({ role }) => role.name);
  const points = user.roles.some(({ role }) => role.key === 'student')
    ? await getLearnerPointsBalance(db, user.id)
    : null;

  return (
    <main>
      <PortalHeader />

      <div className="course-shell">
        <Link className="back-link" href={localizeHref(locale, '/')}>
          {getPortalArrow(locale, 'back')} {extras.back}
        </Link>

        <section className="course-hero" aria-labelledby="account-title">
          <div>
            <p className="eyebrow">{copy.eyebrow}</p>
            <h1 id="account-title" dir="auto">
              {name}
            </h1>
            <p>{copy.intro}</p>
          </div>
          <aside className="course-progress-card" aria-label={extras.status}>
            <strong>{getPortalStatusLabel(locale, 'ACTIVE')}</strong>
            <span>{extras.status}</span>
            <p>{extras.synchronized}</p>
          </aside>
        </section>

        <section className="curriculum" aria-label={copy.identity}>
          <article className="module">
            <div className="module-heading">
              <span>{copy.identity}</span>
              <h2>{extras.profile}</h2>
              <p>{extras.identityChanges}</p>
            </div>
            <dl className="lesson-list">
              <div className="lesson">
                <dt className="lesson-number" aria-hidden="true">
                  01
                </dt>
                <dd className="lesson-copy">
                  <div>{copy.email}</div>
                  <h3 dir="auto">{user.email}</h3>
                  <p>{extras.primaryEmail}</p>
                </dd>
              </div>
              <div className="lesson">
                <dt className="lesson-number" aria-hidden="true">
                  02
                </dt>
                <dd className="lesson-copy">
                  <div>{extras.access}</div>
                  <h3 dir="auto">
                    {roles.length > 0 ? roles.join(', ') : extras.learner}
                  </h3>
                  <p>{extras.rolesBody}</p>
                </dd>
              </div>
              <div className="lesson">
                <dt className="lesson-number" aria-hidden="true">
                  03
                </dt>
                <dd className="lesson-copy">
                  <div>{extras.lastSignIn}</div>
                  <h3>
                    {user.lastSignInAt
                      ? formatLocalizedDate(user.lastSignInAt, locale, {
                          day: 'numeric',
                          month: 'long',
                          year: 'numeric',
                        })
                      : extras.notRecorded}
                  </h3>
                  <p>{extras.lastSignInBody}</p>
                </dd>
              </div>
            </dl>
          </article>
        </section>
        <section
          className="account-settings"
          aria-labelledby="account-settings-title"
        >
          <article className="module account-preferences">
            <h2 id="account-settings-title">{extras.preference}</h2>
            <p>{extras.appearanceBody}</p>
            <PortalThemeToggle locale={locale} />
            <Link href={localizeHref(locale, '/notifications')}>
              {extras.notificationSettings}
            </Link>
          </article>
          <article
            className="module account-profile-panel"
            id="profile-settings"
            aria-labelledby="profile-settings-title"
          >
            <h2 id="profile-settings-title">{extras.manage}</h2>
            <p>{extras.identityChanges}</p>
            <AccountProfile />
          </article>
        </section>
        {points !== null && (
          <section className="curriculum" aria-labelledby="points-title">
            <article className="module">
              <div className="module-heading">
                <h2 id="points-title">{extras.points}</h2>
                {points.reviewRequired ? (
                  <p>{extras.pointsReview}</p>
                ) : (
                  <p>
                    {extras.pointsAvailable}:{' '}
                    <strong>
                      {formatLocalizedNumber(points.availablePoints, locale)}
                    </strong>
                  </p>
                )}
                <p>{extras.pointsExplanation}</p>
              </div>
            </article>
          </section>
        )}
        <section className="dashboard-section">
          <div className="section-heading">
            <h2>{copy.title}</h2>
          </div>
          <div className="student-shortcuts account-tools">
            <Link href={localizeHref(locale, '/notifications')}>
              {getPortalCopy(locale).shell.notifications}
            </Link>
            <Link href={localizeHref(locale, '/progress')}>
              {locale === 'ar'
                ? 'التقدّم'
                : locale === 'fr'
                  ? 'Progression'
                  : 'Progress'}
            </Link>
            <Link href={localizeHref(locale, '/languages')}>
              {locale === 'ar'
                ? 'اللغات'
                : locale === 'fr'
                  ? 'Langues'
                  : 'Languages'}
            </Link>
            <Link href={localizeHref(locale, '/projects')}>
              {locale === 'ar'
                ? 'المشاريع'
                : locale === 'fr'
                  ? 'Projets'
                  : 'Projects'}
            </Link>
            <Link href={localizeHref(locale, '/search')}>
              {getPortalCopy(locale).shell.search}
            </Link>
          </div>
        </section>
        <PortalPrivacyLinks locale={locale} />
      </div>

      <footer>
        <span>© Luminol</span>
        <span>{extras.footer}</span>
      </footer>
    </main>
  );
}
