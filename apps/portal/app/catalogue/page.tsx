import { requireUser } from '@luminol/auth';
import { PortalHeader } from '../../components/portal-header';
import { StudentCatalogue } from '../../components/student-catalogue';
import { getAccessibleCatalogueCourseSlugs } from '../../lib/catalogue.server';
import { getPortalRequestLocale } from '../../lib/request-locale';

export default async function CataloguePage() {
  const user = await requireUser();
  const locale = await getPortalRequestLocale();
  const accessibleCourseSlugs = await getAccessibleCatalogueCourseSlugs(
    user.id,
  );
  return (
    <main>
      <PortalHeader />
      <StudentCatalogue
        locale={locale}
        accessibleCourseSlugs={accessibleCourseSlugs}
      />
    </main>
  );
}
