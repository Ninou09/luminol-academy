import { localizeHref } from '@luminol/localization';
import Link from 'next/link';
import { SiteFooter, SiteHeader } from '../../../components/site-shell';
import { discoverCopy } from '../../../lib/discover-copy';
import { getPublicProgrammeBySlug } from '../../../lib/programme-detail';
import {
  isProgrammeWaitlist,
  localizeProgrammeDelivery,
  localizeProgrammePublicCopy,
} from '../../../lib/programme-presentation';
import { getRequestLocale } from '../../../lib/request-locale';
import { getPublicProgrammes } from '../../../lib/sanity';
import { getSchools } from '../../../lib/schools';
import styles from '../../search/search.module.css';

export const metadata = { robots: { index: false, follow: true } };

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<{ programme?: string | string[] }>;
}) {
  const [locale, params, programmes] = await Promise.all([
    getRequestLocale(),
    searchParams,
    getPublicProgrammes(),
  ]);
  const copy = discoverCopy[locale];
  const schools = getSchools(locale);
  const requested = (
    Array.isArray(params.programme) ? params.programme : [params.programme]
  ).slice(0, 3);
  const selected = (programmes ?? []).filter(({ slug }) =>
    requested.includes(slug.current),
  );
  const details = await Promise.all(
    selected.map(({ slug }) => getPublicProgrammeBySlug(slug.current)),
  );
  const hours = new Intl.NumberFormat(locale, {
    style: 'unit',
    unit: 'hour',
    unitDisplay: 'long',
  });
  const languages = new Intl.DisplayNames(locale, { type: 'language' });
  return (
    <>
      <SiteHeader />
      <main id="main-content" tabIndex={-1} className={styles.main}>
        <h1>{copy.compare}</h1>
        <form
          className={styles.form}
          action={localizeHref(locale, '/programmes/compare')}
        >
          {[0, 1, 2].map((index) => (
            <label key={index}>
              {copy.selection} {new Intl.NumberFormat(locale).format(index + 1)}
              <select name="programme" defaultValue={requested[index] ?? ''}>
                <option value="">{copy.choose}</option>
                {(programmes ?? []).map((row) => (
                  <option key={row.slug.current} value={row.slug.current}>
                    {localizeProgrammePublicCopy(locale, row).title}
                  </option>
                ))}
              </select>
            </label>
          ))}
          <button type="submit">{copy.compare}</button>
        </form>
        {programmes === null && (
          <p>
            <Link href={localizeHref(locale, '/contact')}>
              {copy.unavailable}
            </Link>
          </p>
        )}
        <div className={styles.cards}>
          {selected.map((row, index) => {
            const detail = details[index];
            const info = localizeProgrammePublicCopy(locale, row);
            const audience =
              locale === 'ar'
                ? detail?.audience
                : detail?.localizedCopy?.[locale]?.audience;
            const fields = [
              [copy.school, schools[row.school].name],
              [
                copy.language,
                row.languages.map((lang) => languages.of(lang)).join(' · '),
              ],
              [
                copy.format,
                isProgrammeWaitlist(row.slug.current)
                  ? null
                  : localizeProgrammeDelivery(locale, row.delivery),
              ],
              [
                copy.duration,
                row.durationHours && !isProgrammeWaitlist(row.slug.current)
                  ? hours.format(row.durationHours)
                  : null,
              ],
              [copy.audience, audience?.join(' · ')],
            ];
            return (
              <article key={row.slug.current}>
                <h2>{info.title}</h2>
                <p>{info.summary}</p>
                <dl>
                  {fields.map(([label, value]) => (
                    <div key={label}>
                      <dt>{label}</dt>
                      <dd>{value || copy.unavailable}</dd>
                    </div>
                  ))}
                </dl>
                <Link
                  href={localizeHref(locale, `/programmes/${row.slug.current}`)}
                >
                  {copy.open}
                </Link>
              </article>
            );
          })}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
