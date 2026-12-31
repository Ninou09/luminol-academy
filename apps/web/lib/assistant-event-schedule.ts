import { formatLocalizedDate, type Locale } from '@luminol/localization';
import { normaliseQuestion } from './assistant-text';
import { algeriaDay } from './events';
import type { getVerifiedEventSchedule } from './public-events';

type Schedule = Awaited<ReturnType<typeof getVerifiedEventSchedule>>;
const questions = [
  'What is the next workshop',
  'When is the next workshop',
  'What is the next event',
  'When is the next event',
  'What events are coming up',
  'What events are planned',
  'Upcoming events',
  'Upcoming workshops',
  'Quel est le prochain atelier',
  'Quand est le prochain atelier',
  'Quand aura lieu le prochain atelier',
  'Quel est le prochain événement',
  'Quels sont les prochains événements',
  'Quels sont les ateliers à venir',
  'Événements à venir',
  'ما هي الورشة القادمة',
  'متى الورشة القادمة',
  'متى تعقد الورشة القادمة',
  'ما هو الحدث القادم',
  'ما هي الفعاليات القادمة',
  'ما هي الورشات القادمة',
  'الفعاليات القادمة',
  'الورشات القادمة',
].map(normaliseQuestion);
const intents = new Set(questions);
export function isEventScheduleQuestion(question: string) {
  return intents.has(normaliseQuestion(question));
}
const copy = {
  en: {
    unavailable:
      'I cannot verify the current public events schedule right now. Open Events or contact the academy for an update.',
    confirmed:
      'Upcoming dated events listed in the published schedule (Algeria time):',
    planned: 'The next proposed workshop is not confirmed:',
    empty:
      'No confirmed upcoming event is listed in the current dated schedule.',
    footer:
      'Check Events for details and confirm availability with the academy. This is not a reservation.',
    blida: 'Blida',
    zoom: 'Online (Zoom)',
    venue: 'format not stated',
    time: 'time to be confirmed',
  },
  fr: {
    unavailable:
      'Je ne peux pas vérifier le calendrier public actuel. Consultez Événements ou contactez l’académie pour les dernières informations.',
    confirmed:
      'Événements à venir datés figurant dans le calendrier publié (heure d’Algérie) :',
    planned: 'Le prochain atelier prévisionnel n’est pas confirmé :',
    empty:
      'Aucun événement à venir confirmé ne figure dans le calendrier daté actuel.',
    footer:
      'Consultez Événements pour les détails et confirmez la disponibilité auprès de l’académie. Ceci ne constitue pas une réservation.',
    blida: 'Blida',
    zoom: 'En ligne (Zoom)',
    venue: 'format non indiqué',
    time: 'horaire à confirmer',
  },
  ar: {
    unavailable:
      'لا أستطيع التحقق من جدول الفعاليات المنشور حاليًا. افتح صفحة الفعاليات أو تواصل مع الأكاديمية لمعرفة المستجدات.',
    confirmed: 'الفعاليات القادمة ذات التاريخ المنشور (بتوقيت الجزائر):',
    planned: 'الورشة المقترحة القادمة غير مؤكدة:',
    empty: 'لا توجد فعاليات قادمة مؤكدة ضمن الجدول المؤرخ الحالي.',
    footer:
      'اطلع على صفحة الفعاليات للتفاصيل وتأكد من التوفر مع الأكاديمية. هذا ليس حجزًا.',
    blida: 'البليدة',
    zoom: 'عبر الإنترنت (Zoom)',
    venue: 'الصيغة غير مذكورة',
    time: 'الوقت قيد التأكيد',
  },
} as const;

export function eventScheduleAnswer(schedule: Schedule, locale: Locale) {
  const text = copy[locale];
  if (!schedule) return text.unavailable;
  const date = (value: string) =>
    formatLocalizedDate(`${value}T12:00:00+01:00`, locale, {
      timeZone: 'Africa/Algiers',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  if (schedule.confirmed.length) {
    const lines = schedule.confirmed.slice(0, 2).map((event) => {
      const startsAt = event.startsAt ? new Date(event.startsAt) : null;
      const time =
        startsAt && algeriaDay.format(startsAt) === event.nextDate
          ? formatLocalizedDate(startsAt, locale, {
              timeZone: 'Africa/Algiers',
              hour: '2-digit',
              minute: '2-digit',
              hour12: false,
            })
          : text.time;
      return `${event.title[locale]} — ${date(event.nextDate)}, ${time}, ${event.venue ? text[event.venue] : text.venue}.`;
    });
    return [text.confirmed, ...lines, text.footer].join('\n');
  }
  if (schedule.next && schedule.next.id === null) {
    return [
      text.empty,
      text.planned,
      `${schedule.next.title[locale]} — ${date(schedule.next.date)}, ${text[schedule.next.venue]}.`,
      text.footer,
    ].join('\n');
  }
  return `${text.empty} ${text.footer}`;
}
