import type { Locale } from '@luminol/localization';

import Image from 'next/image';

import { actPhotos, illustrativePhotoCredit } from '../lib/people-photos';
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
        >
          <Image
            src={actPhotos.values.src}
            alt={actPhotos.values.alt[locale]}
            width={actPhotos.values.width}
            height={actPhotos.values.height}
            sizes="(max-width: 860px) 100vw, 36vw"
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
              {[
                [24, 18],
                [85, 12],
                [146, 18],
                [24, 112],
                [85, 118],
                [146, 112],
              ].map(([x, y]) => (
                <g key={`${x}-${y}`}>
                  <line x1={x} y1={y} x2="85" y2="65" />
                  <circle cx={x} cy={y} r="5" />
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
