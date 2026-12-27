import { requireUser } from '@luminol/auth';
import { db, getLearnerPointsBalance } from '@luminol/database';
import {
  formatLocalizedNumber,
  localizeHref,
  type Locale,
} from '@luminol/localization';
import Link from 'next/link';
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
    points: 'Luminol Coins',
    review: 'Balance under review',
    rewards:
      'Learning rewards for verified participation in paid courses, not a cash balance.',
  },
  fr: {
    title: 'Mon profil',
    subtitle: 'Personnalisez votre espace de formation.',
    preferences: 'Préférences',
    notifications: 'Notifications',
    points: 'Luminol Coins',
    review: 'Solde en cours de vérification',
    rewards:
      'Récompenses pour la participation vérifiée aux formations payantes, sans valeur monétaire.',
  },
  ar: {
    title: 'ملفي الشخصي',
    subtitle: 'خصّص فضاءك التعليمي.',
    preferences: 'التفضيلات',
    notifications: 'الإشعارات',
    points: 'عملات لومينول',
    review: 'الرصيد قيد المراجعة',
    rewards:
      'مكافآت للمشاركة الموثّقة في الدورات المدفوعة وليست رصيدًا نقديًا.',
  },
} as const satisfies Record<Locale, Record<string, string>>;

export default async function AccountPage() {
  const user = await requireUser();
  const locale = await getPortalRequestLocale();
  const t = copy[locale];
  const points = user.roles.some(({ role }) => role.key === 'student')
    ? await getLearnerPointsBalance(db, user.id)
    : null;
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
          {points !== null && (
            <section className="account-card" id="points-title">
              <h2>{t.points}</h2>
              <strong>
                {points.reviewRequired
                  ? t.review
                  : formatLocalizedNumber(points.availablePoints, locale)}
              </strong>
              <p>{t.rewards}</p>
            </section>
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
