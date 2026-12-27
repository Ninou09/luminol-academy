import { requireUser } from '@luminol/auth';
import { db, getLearnerPointsBalance } from '@luminol/database';
import { localizeHref, type Locale } from '@luminol/localization';
import Link from 'next/link';
import { LearnerAccountReference } from '../../components/learner-account-reference';
import { getOwnLearnerAccountReference } from '../../lib/learner-account-reference.server';
import { StudentCoinsStatus } from '../../components/student-coins-status';
import { AccountProfile } from '../../components/account-profile';
import { PortalHeader } from '../../components/portal-header';
import { PortalThemeToggle } from '../../components/portal-theme';
import { PortalPrivacyLinks } from '../../components/portal-privacy-links';
import { getPortalRequestLocale } from '../../lib/request-locale';

const copy = {
  en: {
    title: 'My profile',
    subtitle: 'Make your learning space your own.',
    preferences: 'Preferences',
    notifications: 'Notifications',
  },
  fr: {
    title: 'Mon profil',
    subtitle: 'Personnalisez votre espace de formation.',
    preferences: 'Préférences',
    notifications: 'Notifications',
  },
  ar: {
    title: 'ملفي الشخصي',
    subtitle: 'خصّص فضاءك التعليمي.',
    preferences: 'التفضيلات',
    notifications: 'الإشعارات',
  },
} as const satisfies Record<Locale, Record<string, string>>;

export default async function AccountPage() {
  const user = await requireUser();
  const locale = await getPortalRequestLocale();
  const t = copy[locale];
  const isStudent = user.roles.some(({ role }) => role.key === 'student');
  const [points, accountReference] = await Promise.all([
    isStudent ? getLearnerPointsBalance(db, user.id) : Promise.resolve(null),
    getOwnLearnerAccountReference(user),
  ]);
  return (
    <main>
      <PortalHeader />
      <div className="account-shell">
        <header className="account-heading">
          <span aria-hidden="true">✦</span>
          <div>
            <h1>{t.title}</h1>
            <p>{t.subtitle}</p>
          </div>
        </header>
        <AccountProfile
          locale={locale}
          fallbackName={[user.firstName, user.lastName]
            .filter(Boolean)
            .join(' ')}
          fallbackEmail={user.email}
        />
        <div className="account-grid">
          <section className="account-card">
            <h2>{t.preferences}</h2>
            <PortalThemeToggle locale={locale} />
            <Link
              href={localizeHref(locale, '/notifications')}
              className="account-secondary-action"
            >
              {t.notifications}{' '}
              <span aria-hidden="true">{locale === 'ar' ? '←' : '→'}</span>
            </Link>
          </section>
          {isStudent && <StudentCoinsStatus locale={locale} points={points} />}
          {accountReference && (
            <LearnerAccountReference
              locale={locale}
              reference={accountReference}
            />
          )}
        </div>
        <PortalPrivacyLinks locale={locale} />
      </div>
      <footer>
        <span>© Luminol Academy</span>
        <span>{t.title}</span>
      </footer>
    </main>
  );
}
