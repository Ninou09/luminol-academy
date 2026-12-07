export function foldSearch(text: string) {
  return text
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[\p{M}ـ]/gu, '')
    .replace(/[ىی]/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

// Preserve the original atlas’s everyday and Darja search vocabulary.
const synonyms = [
  [
    [
      'stress',
      'anxiety',
      'anxiete',
      'angoisse',
      'panic',
      'ضغط',
      'توتر',
      'خوف',
      'نقلق',
      'مقلق',
      'قلق',
    ],
    ['قلق', 'ضغط', 'توتر', 'خوف', 'هلع'],
  ],
  [
    ['sleep', 'sommeil', 'insomnia', 'نوم', 'سهر', 'ارق'],
    ['نوم', 'ارق', 'راحه'],
  ],
  [
    ['sad', 'depression', 'triste', 'حزن', 'حزين', 'اكتئاب', 'مكتئب'],
    ['حزن', 'مزاج', 'اكتئاب'],
  ],
  [
    ['anger', 'colere', 'غضب', 'نغضب', 'معصب'],
    ['غضب', 'انفعال'],
  ],
  [
    ['boundaries', 'limites', 'حدود', 'نرفض'],
    ['حدود', 'رفض', 'حزم'],
  ],
  [
    ['couple', 'marriage', 'mariage', 'زواج', 'زوج', 'زوجه'],
    ['زوج', 'علاق', 'تواصل'],
  ],
  [
    [
      'child',
      'kid',
      'enfant',
      'parent',
      'طفل',
      'ولد',
      'ابني',
      'ابنتي',
      'اولياء',
    ],
    ['طفل', 'والد', 'اسره', 'تربيه'],
  ],
  [
    ['work', 'job', 'travail', 'burnout', 'عمل', 'خدمه', 'احتراق'],
    ['عمل', 'احتراق', 'ارهاق'],
  ],
  [
    ['grief', 'deuil', 'loss', 'فقد', 'موت', 'حداد'],
    ['فقد', 'حزن', 'حداد'],
  ],
  [
    ['trauma', 'صدمه', 'traumatisme'],
    ['صدمه', 'امان'],
  ],
  [
    ['communication', 'talk', 'parler', 'تواصل', 'نهدر', 'حوار'],
    ['تواصل', 'حوار', 'اصغاء'],
  ],
  [
    ['thoughts', 'pensees', 'افكار', 'نفكر', 'وسواس'],
    ['افكار', 'تفكير', 'وسواس'],
  ],
] as const;

export function resourceSearchScore(
  haystack: string,
  title: string,
  query: string,
) {
  if (!query) return 1;
  const terms = query.split(' ');
  const alternatives = synonyms.flatMap(([triggers, equivalents]) =>
    triggers.some((trigger) => terms.includes(foldSearch(trigger)))
      ? [...equivalents]
      : [],
  );
  const heading = foldSearch(title);
  return (
    (haystack.includes(query) ? 10 : 0) +
    terms.reduce(
      (score, term) =>
        score + (heading.includes(term) ? 4 : haystack.includes(term) ? 1 : 0),
      0,
    ) +
    alternatives.reduce(
      (score, term) => score + Number(haystack.includes(foldSearch(term))),
      0,
    )
  );
}
