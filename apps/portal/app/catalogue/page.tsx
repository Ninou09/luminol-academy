import { requireUser } from '@luminol/auth';
import { PortalHeader } from '../../components/portal-header';
import { StudentCatalogue } from '../../components/student-catalogue';
import { catalogueSection } from '../../lib/catalogue-navigation';
import { getAccessibleCatalogueCourseSlugs } from '../../lib/catalogue.server';
import { getPortalRequestLocale } from '../../lib/request-locale';

export default async function CataloguePage({
  searchParams,
}: {
  searchParams: Promise<{ section?: string | string[] }>;
}) {
  const user = await requireUser();
  const locale = await getPortalRequestLocale();
  const section = catalogueSection((await searchParams).section);
  const accessibleCourseSlugs = await getAccessibleCatalogueCourseSlugs(
    user.id,
  );
  return (
    <main>
      <PortalHeader />
      <StudentCatalogue
        locale={locale}
        section={section}
        accessibleCourseSlugs={accessibleCourseSlugs}
      />
    </main>
  );
}
