'use client';
import { useState } from 'react';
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
    'Load Facebook player',
    'Loading the player connects to Meta. You can also open the clip directly.',
    'Close player',
  ],
  fr: [
    'La psychologie de l’enfant en classe',
    'Un extrait du cours où la formatrice explique la modification du comportement à l’aide d’une projection.',
    'Charger le lecteur Facebook',
    'Le lecteur se connecte à Meta. Vous pouvez aussi ouvrir la vidéo directement.',
    'Fermer le lecteur',
  ],
  ar: [
    'من دورة علم نفس الطفل',
    'مقتطف من حصة تشرح فيها المدرّبة تعديل السلوك بالاستعانة بعرض مرئي.',
    'تحميل مشغّل فيسبوك',
    'عند تحميل المشغّل سيتصل متصفحك بميتا. يمكنك أيضًا فتح المقطع مباشرة.',
    'إغلاق المشغّل',
  ],
} as const;

export function LessonReel({ locale }: { locale: Locale }) {
  const [enabled, enable] = useState(false);
  const [title, subtitle, load, notice, close] = labels[locale];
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
        <button
          type="button"
          aria-expanded={enabled}
          aria-controls="lesson-player"
          onClick={() => enable(!enabled)}
        >
          {enabled ? close : load}
        </button>
        <p>
          <small>{notice}</small>
        </p>
        <div className={styles.networks}>
          <a href={video} rel="noreferrer" target="_blank">
            Facebook ↗
          </a>
          <a href={instagram} rel="noreferrer" target="_blank">
            Instagram ↗
          </a>
        </div>
      </div>
      <div className={styles.media} id="lesson-player">
        {enabled ? (
          <iframe
            src={
              'https://www.facebook.com/plugins/video.php?href=' +
              encodeURIComponent(video) +
              '&show_text=false&width=320&height=569&autoplay=false'
            }
            title={title}
            allowFullScreen
            referrerPolicy="no-referrer"
          />
        ) : (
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
        )}
      </div>
    </section>
  );
}
