import type { Locale } from '@luminol/localization';

import { addressCopy, officialAddress } from '../lib/contact-channels';
import { LiveMap } from './live-map';
import styles from './address-card.module.css';

export function AddressCard({ locale }: { locale: Locale }) {
  const copy = addressCopy[locale];
  return (
    <LiveMap
      latitude={officialAddress.latitude}
      longitude={officialAddress.longitude}
      language={locale}
      copy={copy.map}
    >
      <div className={styles.addressHeader}>
        <p className={styles.eyebrow}>{copy.visit}</p>
        <h3>{copy.title}</h3>
        <address>
          <strong>Luminol Academy</strong>
          <br />
          {officialAddress.street[locale]}
          <br />
          {officialAddress.city[locale]}, {officialAddress.country[locale]}
        </address>
      </div>
    </LiveMap>
  );
}
