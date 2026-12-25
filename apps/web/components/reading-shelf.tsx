import type { Locale } from '@luminol/localization';
import { clinicalPathways, familyPathways } from '../lib/psychology-library';
import { reviewedProgrammePath } from '../lib/reviewed-programme-outlines';
import { localizeProgrammePublicCopy } from '../lib/programme-presentation';
import type { PublicCmsProgramme } from '../lib/sanity';
import { getVisualResources } from '../lib/visual-resources/data';
import { visualResourcesPath } from '../lib/visual-resources/copy';
import { ReadingHistory } from './reading-history';

export function ReadingShelf({
  locale,
  programmes,
}: {
  locale: Locale;
  programmes?: readonly PublicCmsProgramme[] | null;
}) {
  const entries = [
    ...getVisualResources(locale).map(({ id, title }) => ({
      id: 'r:' + id,
      title,
      path: visualResourcesPath + '?resource=' + id,
    })),
    ...[...clinicalPathways, ...familyPathways].map(({ slug, title }) => ({
      id: 'o:' + slug,
      title: title[locale],
      path: reviewedProgrammePath(slug),
    })),
    ...(programmes ?? []).map((p) => ({
      id: 'p:' + p.slug.current,
      title: localizeProgrammePublicCopy(locale, p).title,
      path: '/programmes/' + p.slug.current,
    })),
  ];
  return <ReadingHistory locale={locale} entries={entries} />;
}
