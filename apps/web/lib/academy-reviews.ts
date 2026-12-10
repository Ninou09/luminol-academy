import type { Locale } from '@luminol/localization';

export const academyReviewImageWidth = 520;

// Each crop preserves the author's display name, avatar and full comment.
// The accompanying quotations are excerpts.
export const academyReviews = [
  {
    id: 'learning',
    file: '5812',
    author: 'Anfel Boutelis',
    height: 232,
    quote: {
      en: 'The way you simplified the information and connected it to real life made learning enjoyable and easy.',
      fr: 'Votre façon de simplifier les informations et de les relier à la réalité a rendu l’apprentissage agréable et facile.',
      ar: 'أسلوبك في تبسيط المعلومات وربطها بالواقع جعل التعلم ممتعًا وسهلًا.',
    },
  },
  {
    id: 'practice',
    file: '5813',
    author: 'Bichou Torina',
    height: 232,
    quote: {
      en: 'The way you simplified the concepts and linked them to practice enriched our knowledge and developed our professional skills.',
      fr: 'La façon dont vous avez simplifié les concepts et les avez reliés à la pratique a enrichi nos connaissances et développé nos compétences professionnelles.',
      ar: 'كان لخبرتك وحسن حرصك على تبسيط المفاهيم وربطها بالتطبيق العملي، أثر كبير في إثراء معارفنا وتنمية كفاءاتنا المهنية.',
    },
  },
  {
    id: 'application',
    file: '5813',
    author: 'وماتوفيقي إلا بالله',
    height: 104,
    quote: {
      en: 'The practical part was a highlight of the course. It helped consolidate and deepen our understanding.',
      fr: 'La partie pratique était un point fort de la formation. Elle a permis de consolider et d’approfondir notre compréhension.',
      ar: 'كان الجانب التطبيقي من أبرز مميزات الدورة، إذ أسهم في ترسيخ الفهم وتوسيع مداه.',
    },
  },
  {
    id: 'attention',
    file: '5811',
    author: 'Halla Slamani',
    height: 169,
    quote: {
      en: 'It was the only course where we didn’t want to leave the room even when time was up.',
      fr: 'C’est la seule formation où nous ne voulions pas quitter la salle, même quand l’heure était écoulée.',
      ar: 'الدورة الوحيدة لي حتى وينتهي الوقت مانقدروش نخرجو من القاعة.',
    },
  },
  {
    id: 'benefit',
    file: '5815',
    author: 'Moni Mounira',
    height: 73,
    quote: {
      en: 'It was an excellent course. I personally got a lot out of it.',
      fr: 'C’était une excellente formation. Personnellement, j’en ai beaucoup retiré.',
      ar: 'كانت دورة في القمة استفدت شخصيًا.',
    },
  },
  {
    id: 'rich',
    file: '5818',
    author: 'Nę SRînę',
    height: 130,
    quote: {
      en: 'It was an enjoyable course, rich in information. Thank you for your dedication and effort.',
      fr: 'C’était une formation agréable et riche en informations. Merci pour votre dévouement et vos efforts.',
      ar: 'كانت دورة ممتعة وثرية من حيث المعلومات شكرًا أستاذة على تفانيك ومجهوداتك.',
    },
  },
  {
    id: 'gratitude',
    file: '5816',
    author: 'أم عبد الرحمان',
    height: 134,
    quote: {
      en: 'A distinctive course full of valuable information. I was very happy to be there with you.',
      fr: 'Une formation remarquable, riche en informations utiles. J’ai été très heureuse d’être parmi vous.',
      ar: 'دورة متميزة وثرية بالمعلومات القيّمة. سعدت جدًا لتواجدي معكم.',
    },
  },
  {
    id: 'peers',
    file: '5820',
    author: 'Amina Aabir',
    height: 139,
    quote: {
      en: 'The information was very valuable. I was delighted to learn with such a skilled instructor and a wonderful group of peers.',
      fr: 'Les informations étaient très précieuses. J’ai été ravie d’apprendre auprès d’une formatrice aussi compétente et d’un groupe de collègues formidables.',
      ar: 'كانت دورة رائعة ومعلومات جد قيّمة، سررت جدًا بأن كنت مع الأستاذة ذات الكفاءة الممتازة وضمن فريق من الزملاء الرائعين.',
    },
  },
  {
    id: 'insights',
    file: '5817',
    author: 'Samou Sam',
    height: 102,
    quote: {
      en: 'Many thanks to the instructor for the valuable and wonderful information.',
      fr: 'Un grand merci à la formatrice pour ces informations précieuses et enrichissantes.',
      ar: 'شكرًا للأستاذة خداوي على هذه المعلومات القيّمة والجميلة، شكرًا جزيلًا.',
    },
  },
] as const satisfies readonly {
  id: string;
  file: string;
  author: string;
  height: number;
  quote: Record<Locale, string>;
}[];
