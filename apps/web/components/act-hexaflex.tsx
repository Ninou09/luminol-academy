import type { Locale } from '@luminol/localization';

import Image from 'next/image';

import { illustrativePhotoCredit } from '../lib/people-photos';
import { actPagePhotos } from '../lib/act-page-photos';
import styles from './act-hexaflex.module.css';

const copy: Record<
  Locale,
  {
    eyebrow: string;
    title: string;
    body: string;
    centre: string;
    selection: string;
    processes: readonly { name: string; hint: string }[];
  }
> = {
  en: {
    eyebrow: 'The ACT model',
    title: 'Six processes, one flexible mind.',
    body: 'Acceptance and Commitment Therapy works with six connected processes that together build psychological flexibility. The course explores each of them in practice.',
    centre: 'Psychological flexibility',
    selection: 'Choose an ACT process',
    processes: [
      { name: 'Acceptance', hint: 'Making room for difficult feelings' },
      { name: 'Cognitive defusion', hint: 'Seeing thoughts as thoughts' },
      { name: 'Present moment', hint: 'Contact with the here and now' },
      { name: 'Self-as-context', hint: 'The observing self' },
      { name: 'Values', hint: 'What truly matters' },
      { name: 'Committed action', hint: 'Steps guided by values' },
    ],
  },
  fr: {
    eyebrow: 'Le modèle ACT',
    title: 'Six processus, un esprit flexible.',
    body: 'La thérapie d’acceptation et d’engagement s’appuie sur six processus reliés qui, ensemble, développent la flexibilité psychologique. La formation les explore en pratique.',
    centre: 'Flexibilité psychologique',
    selection: 'Choisir un processus de l’ACT',
    processes: [
      {
        name: 'Acceptation',
        hint: 'Faire de la place aux émotions difficiles',
      },
      {
        name: 'Défusion cognitive',
        hint: 'Voir les pensées comme des pensées',
      },
      { name: 'Moment présent', hint: 'Le contact avec l’ici et maintenant' },
      { name: 'Soi comme contexte', hint: 'Le soi observateur' },
      { name: 'Valeurs', hint: 'Ce qui compte vraiment' },
      { name: 'Action engagée', hint: 'Des pas guidés par les valeurs' },
    ],
  },
  ar: {
    eyebrow: 'نموذج ACT',
    title: 'ست عمليات، وعقل مرن واحد.',
    body: 'يعمل العلاج بالتقبل والالتزام على ست عمليات مترابطة تبني معًا المرونة النفسية، ويستكشف التكوين كل واحدة منها بشكل عملي.',
    centre: 'المرونة النفسية',
    selection: 'اختر إحدى عمليات ACT',
    processes: [
      { name: 'التقبّل', hint: 'إفساح المجال للمشاعر الصعبة' },
      { name: 'فكّ الاندماج المعرفي', hint: 'رؤية الأفكار كأفكار' },
      { name: 'اللحظة الحاضرة', hint: 'التواصل مع هنا والآن' },
      { name: 'الذات كسياق', hint: 'الذات الملاحِظة' },
      { name: 'القيم', hint: 'ما يهم حقًا' },
      { name: 'الفعل الملتزم', hint: 'خطوات توجهها القيم' },
    ],
  },
};

/** The ACT "hexaflex": six processes around psychological flexibility. */
export function ActHexaflex({ locale }: { locale: Locale }) {
  const text = copy[locale];
  return (
    <section className={styles.section} aria-labelledby="act-hexaflex-title">
      <div className={styles.intro}>
        <p className={styles.eyebrow}>{text.eyebrow}</p>
        <h2 id="act-hexaflex-title" data-no-split>
          {text.title}
        </h2>
        <p>{text.body}</p>
        <figure
          className={styles.valuesPhoto}
          data-media-source={illustrativePhotoCredit.source}
          data-media-license={illustrativePhotoCredit.license}
          data-media-crop="center-center"
          data-programme-photo-reveal
          data-act-model-photo
        >
          <Image
            src={actPagePhotos.flexibility.src}
            alt={actPagePhotos.flexibility.alt[locale]}
            width={actPagePhotos.flexibility.width}
            height={actPagePhotos.flexibility.height}
            sizes="(max-width: 860px) 100vw, 36vw"
            quality={90}
          />
        </figure>
      </div>
      <fieldset className={styles.interactive}>
        <legend>{text.selection}</legend>
        <div className={styles.selection}>
          {text.processes.map((process, index) => (
            <label className={styles.option} key={process.name}>
              <input
                type="radio"
                name="act-process"
                value={index}
                defaultChecked={index === 0}
                aria-describedby={`act-process-description-${index}`}
              />
              <span>{process.name}</span>
            </label>
          ))}
          <div className={styles.model}>
            <svg
              className={styles.connections}
              viewBox="0 0 170 130"
              aria-hidden="true"
            >
              <path
                className={styles.engraving}
                d="M85 2 142 34V96L85 128 28 96V34Z M85 43 104 54V76L85 87 66 76V54Z"
              />
              {[
                ['85,8 136,37 109,51 85,37', 109, 32],
                ['136,37 136,93 109,79 109,51', 123, 65],
                ['136,93 85,122 85,93 109,79', 109, 98],
                ['85,122 34,93 61,79 85,93', 61, 98],
                ['34,93 34,37 61,51 61,79', 47, 65],
                ['34,37 85,8 85,37 61,51', 61, 32],
              ].map(([shape, x, y]) => (
                <g key={shape} className={styles.segment}>
                  <polygon points={String(shape)} />
                  <circle cx={x} cy={y} r="3" />
                </g>
              ))}
              <circle className={styles.centre} cx="85" cy="65" r="13" />
            </svg>
            <strong>{text.centre}</strong>
            <ul className={styles.explanations}>
              {text.processes.map((process, index) => (
                <li id={`act-process-description-${index}`} key={process.name}>
                  {process.hint}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </fieldset>
    </section>
  );
}
