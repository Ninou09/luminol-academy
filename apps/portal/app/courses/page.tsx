import { requireUser } from '@luminol/auth';
import { PortalHeader } from '../../components/portal-header';
import { StudentEnrollments } from '../../components/student-enrollments';
import { getLearnerDashboard } from '../../lib/dashboard.server';
import { studentEnquiryHistoryEnabled } from '../../lib/student-enquiry.server';
import { getPortalRequestLocale } from '../../lib/request-locale';

export default async function MyCoursesPage() {
  const user = await requireUser();
  const locale = await getPortalRequestLocale();
  const dashboard = await getLearnerDashboard(user.id);
  return (
    <main>
      <PortalHeader />
      <StudentEnrollments
        locale={locale}
        courses={dashboard.courses}
        requestsEnabled={
          studentEnquiryHistoryEnabled() &&
          user.roles.some(({ role }) => role.key === 'student')
        }
        now={new Date()}
      />
    </main>
  );
}
