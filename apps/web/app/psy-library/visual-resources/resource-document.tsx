import { localizeHref, type Locale } from '@luminol/localization';
import type { ReactNode } from 'react';

import { AcademyLogo } from '../../../components/academy-logo';
import {
  visualResourcesCopy,
  visualResourcesPath,
} from '../../../lib/visual-resources/copy';
import { resolvePublicSiteOrigin } from '../../../lib/site-url';
import type { VisualResource } from '../../../lib/visual-resources/data';
import { ResourceFigure } from './resource-figure';
import styles from './atlas.module.css';

const printLabels = {
  en: { source: 'Original resource', date: 'Date', notes: 'Notes' },
  fr: { source: 'Ressource originale', date: 'Date', notes: 'Notes' },
  ar: { source: 'المورد الأصلي', date: 'التاريخ', notes: 'ملاحظات' },
} as const;

function PrintDate({ locale }: { locale: Locale }) {
  return (
    <span className={styles.printDate} data-resource-date>
      <span>{printLabels[locale].date}</span>
      <span className={styles.dateLine} aria-hidden="true" />
    </span>
  );
}

export function ResourceDocument({
  resource,
  locale,
  print = false,
  actions,
  children,
}: {
  resource: VisualResource;
  locale: Locale;
  print?: boolean;
  actions?: ReactNode;
  children?: ReactNode;
}) {
  const copy = visualResourcesCopy[locale];
  const source = new URL(
    localizeHref(locale, visualResourcesPath),
    resolvePublicSiteOrigin(),
  );
  source.searchParams.set('resource', resource.id);

  return (
    <article
      className={print ? styles.printSheet : styles.paper}
      data-resource-paper={print ? undefined : resource.id}
      data-print-resource={print ? resource.id : undefined}
      data-resource-format={resource.format}
      data-resource-kind={resource.kind ?? resource.format}
    >
      <div className={styles.documentHead}>
        <div className={styles.documentBrand}>
          <AcademyLogo className={styles.documentLogo ?? ''} />
          <span>{copy.library}</span>
        </div>
        <div className={styles.documentEdition}>
          <bdi dir="ltr">{resource.id.toUpperCase()}</bdi>
          <span>{copy[resource.format]}</span>
        </div>
      </div>
      <div className={styles.documentTitle}>
        {print && resource.format === 'worksheet' ? (
          <div className={styles.printMetadata}>
            <p className={styles.paperMeta}>{resource.topic}</p>
            <PrintDate locale={locale} />
          </div>
        ) : (
          <p className={styles.paperMeta}>{resource.topic}</p>
        )}
        <h2
          id={print ? undefined : 'atlas-reader-title'}
          tabIndex={print ? undefined : -1}
        >
          {resource.title}
        </h2>
        <p className={styles.paperIntro}>{resource.subtitle}</p>
        {actions}
      </div>
      <div className={styles.documentBody}>
        <ResourceFigure resource={resource} locale={locale} />
        {'example' in resource && (
          <div className={styles.example}>
            <strong>{copy.example}</strong>
            <p>{resource.example}</p>
          </div>
        )}
        {'takeaway' in resource && (
          <div className={styles.example}>
            <strong>{copy.takeaway}</strong>
            <p>{resource.takeaway}</p>
          </div>
        )}
        {print && resource.format !== 'worksheet' && (
          <div className={styles.documentNotes}>
            <div className={styles.printMetadata}>
              <strong>{printLabels[locale].notes}</strong>
              <PrintDate locale={locale} />
            </div>
            <div className={styles.notesLines} aria-hidden="true">
              <i />
              <i />
              <i />
            </div>
          </div>
        )}
      </div>
      <div className={styles.documentNotice}>
        <strong>{copy.review}</strong>
        <p>{copy.notice}</p>
        {print && (
          <p className={styles.printSource} data-resource-source>
            <strong>{printLabels[locale].source}:</strong>{' '}
            <a href={source.href} dir="ltr">
              {source.href}
            </a>
          </p>
        )}
      </div>
      {children}
    </article>
  );
}
