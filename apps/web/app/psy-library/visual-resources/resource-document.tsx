import type { Locale } from '@luminol/localization';
import type { ReactNode } from 'react';

import { AcademyLogo } from '../../../components/academy-logo';
import { visualResourcesCopy } from '../../../lib/visual-resources/copy';
import type { VisualResource } from '../../../lib/visual-resources/data';
import { ResourceFigure } from './resource-figure';
import styles from './atlas.module.css';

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
        <p className={styles.paperMeta}>{resource.topic}</p>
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
            <strong>
              {{ en: 'Notes', fr: 'Notes', ar: 'ملاحظات' }[locale]}
            </strong>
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
      </div>
      {children}
    </article>
  );
}
