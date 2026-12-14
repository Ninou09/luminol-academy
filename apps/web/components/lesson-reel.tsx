import type { Locale } from '@luminol/localization';
import Image from 'next/image';
import { academyArchive } from '../lib/academy-archive';
import styles from './lesson-reel.module.css';

const video = 'https://www.facebook.com/reel/1734053738330952';
const instagram =
  'https://www.instagram.com/luminol_academy_psy/reel/Dfsb3jag_xI/';
const labels = {
  en: [
    'Child psychology in class',
    'A short look at how a trainer explains behaviour change using a projected example.',
    'Watch on Facebook',
  ],
  fr: [
    'La psychologie de l’enfant en classe',
    'Un extrait du cours où la formatrice explique la modification du comportement à l’aide d’une projection.',
    'Voir sur Facebook',
  ],
  ar: [
    'من دورة علم نفس الطفل',
    'مقتطف من حصة تشرح فيها المدرّبة تعديل السلوك بالاستعانة بعرض مرئي.',
    'شاهد على فيسبوك',
  ],
} as const;

export function LessonReel({ locale }: { locale: Locale }) {
  const [title, subtitle, watch] = labels[locale];
  const photo = academyArchive.founderTeaching;
  return (
    <section className={styles.lesson} aria-labelledby="lesson-title">
      <div>
        <small>
          {' '}
          Luminol Academy · <bdi>00:40</bdi>
        </small>
        <h2 id="lesson-title">{title}</h2>
        <p>{subtitle}</p>
        <div className={styles.networks}>
          <a href={video} rel="noreferrer" target="_blank">
            {watch} ↗
          </a>
          <a href={instagram} rel="noreferrer" target="_blank">
            Instagram ↗
          </a>
        </div>
      </div>
      <div className={styles.media}>
        <figure
          data-media-source={photo.credit?.source}
          data-media-license={photo.credit?.license}
          data-media-crop={photo.credit?.crop}
        >
          <Image
            src={photo.src}
            alt={photo.alt[locale]}
            width={photo.width}
            height={photo.height}
            sizes="320px"
          />
          <figcaption>{photo.credit?.label[locale]}</figcaption>
        </figure>
      </div>
    </section>
  );
}
