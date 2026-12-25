import type { Locale } from '@luminol/localization';

import { visualResourcesCopy } from '../../../lib/visual-resources/copy';
import type { VisualResource } from '../../../lib/visual-resources/data';
import styles from './atlas.module.css';

export function ResourceFigure({
  resource,
  locale,
}: {
  resource: VisualResource;
  locale: Locale;
}) {
  const copy = visualResourcesCopy[locale];

  if ('nodes' in resource) {
    return (
      <figure className={styles.diagram} data-diagram={resource.kind}>
        <figcaption>
          <span>{resource.center}</span>
        </figcaption>
        <ol>
          {resource.nodes.map(({ label, detail }) => (
            <li key={label}>
              <strong>{label}</strong>
              <span>{detail}</span>
            </li>
          ))}
        </ol>
      </figure>
    );
  }

  if ('rows' in resource) {
    return (
      <div className={styles.table}>
        <table aria-label={resource.title}>
          <thead>
            <tr>
              {resource.headers.map((value) => (
                <th key={value} scope="col">
                  {value}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {resource.rows.map(([heading, ...values]) => (
              <tr key={heading}>
                <th scope="row">{heading}</th>
                {values.map((value, index) => (
                  <td key={resource.headers[index + 1]}>{value}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (resource.kind === 'tracker') {
    return (
      <div className={styles.table} data-tracker>
        <table aria-label={resource.title}>
          <thead>
            <tr>
              {copy.trackerColumns.map((value) => (
                <th key={value} scope="col">
                  {value}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {copy.days.map((day) => (
              <tr key={day}>
                <th scope="row">{day}</th>
                {copy.trackerColumns.slice(1).map((value) => (
                  <td key={value} />
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <ol className={styles.worksheet}>
      {resource.fields.map((field) => (
        <li key={field}>
          <span>{field}</span>
          <div className={styles.writingArea} aria-hidden="true">
            <i />
            <i />
            <i />
          </div>
        </li>
      ))}
    </ol>
  );
}
