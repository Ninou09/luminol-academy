import { requireUser } from '@luminol/auth';
import { db, getLearnerPointsBalance } from '@luminol/database';
import { StudentPointsBadge } from './student-points-badge';
import { getCommonDictionary, localizeHref } from '@luminol/localization';
import { Wordmark } from '@luminol/ui';
import Link from 'next/link';

import { getInstructorWorkspaceCopy } from '../lib/instructor-workspace-localization';
import { hasInstructorWorkspaceAccess } from '../lib/instructor-workspace.server';
import { getOrganizationAnalyticsCopy } from '../lib/organization-analytics-localization';
import { getOrganizationManagerCopy } from '../lib/organization-manager-localization';
import { hasOrganizationManagerAccess } from '../lib/organization-manager.server';
import { getPortalCopy } from '../lib/portal-localization';
import { getProfessionalReviewerCopy } from '../lib/professional-reviewer-localization';
import { hasProfessionalReviewerAccess } from '../lib/professional-reviewer.server';
import { getPortalRequestLocale } from '../lib/request-locale';
import { PortalLanguageSwitcher } from './portal-language-switcher';
import { StudentSidebar } from './student-sidebar';
import { PortalThemeToggle } from './portal-theme';
import { AccountMenu } from './account-profile';

export async function PortalHeader() {
  const user = await requireUser();
  const locale = await getPortalRequestLocale();
  const copy = getPortalCopy(locale);
  const reviewsCopy = getProfessionalReviewerCopy(locale);
  const instructorCopy = getInstructorWorkspaceCopy(locale);
  const managerCopy = getOrganizationManagerCopy(locale);
  const organizationAnalyticsCopy = getOrganizationAnalyticsCopy(locale);
  const common = getCommonDictionary(locale);
  const [canTeachCohorts, canReviewProjects, canManageOrganization, points] =
    await Promise.all([
      hasInstructorWorkspaceAccess(user.id),
      hasProfessionalReviewerAccess(user.id),
      hasOrganizationManagerAccess(user.id),
      user.roles.some(({ role }) => role.key === 'student')
        ? getLearnerPointsBalance(db, user.id)
        : Promise.resolve(null),
    ]);

  const extra = [
    ...(canReviewProjects
      ? [{ label: reviewsCopy.nav, path: '/reviews' }]
      : []),
    ...(canTeachCohorts
      ? [{ label: instructorCopy.nav, path: '/instructor' }]
      : []),
    ...(canManageOrganization
      ? [
          { label: managerCopy.nav, path: '/organization' },
          {
            label: organizationAnalyticsCopy.title,
            path: '/organization/analytics',
          },
        ]
      : []),
  ];
  return (
    <>
      <header className="portal-header">
        <Link
          href={localizeHref(locale, '/')}
          className="brand-link"
          aria-label={copy.shell.homeAria}
        >
          <Wordmark />
        </Link>
        <div className="portal-account">
          <PortalLanguageSwitcher
            locale={locale}
            label={common.languageSelectorLabel}
          />
          <StudentPointsBadge locale={locale} points={points} />
          <PortalThemeToggle locale={locale} compact />
          <AccountMenu locale={locale} />
        </div>
      </header>
      <StudentSidebar
        locale={locale}
        extra={extra}
        showRequests={user.roles.some(({ role }) => role.key === 'student')}
      />
    </>
  );
}
