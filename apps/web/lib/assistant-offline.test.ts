import { describe, expect, it } from 'vitest';

import {
  answerFromSite,
  normaliseQuestion,
  assistantPages,
  founderTeachingLanguageAnswer,
} from './assistant-offline';

describe('assistant answers from site facts', () => {
  it('answers opening hours in English, French, Arabic and Darja', () => {
    expect(answerFromSite('What are your opening hours?', 'en')).toContain(
      'closed on Friday',
    );
    expect(answerFromSite('Quels sont vos horaires ?', 'fr')).toContain(
      'vendredi',
    );
    expect(answerFromSite('ما هي أوقات العمل؟', 'ar')).toContain('الجمعة');
    expect(answerFromSite('waqtach tfat7o?', 'ar')).toContain('الجمعة');
  });

  it('never states an amount for fees', () => {
    for (const [question, locale] of [
      ['need prices', 'en'],
      ['combien coûte une consultation ?', 'fr'],
      ['شحال السومة تاع الدورة؟', 'ar'],
    ] as const) {
      const answer = answerFromSite(question, locale);
      expect(answer).not.toMatch(/\d{3,}\s?(da|dzd|دج|dinar)/i);
      expect(answer).toContain('+213 553 14 02 93');
    }
  });

  it('uses the current catalogue and preserves waitlist status', () => {
    const answer = answerFromSite('Which courses do you offer?', 'en', [
      {
        _id: 'act',
        slug: { current: 'acceptance-commitment-therapy-act' },
        title: 'العلاج بالتقبل والالتزام',
        summary: 'Public course summary',
        school: 'psychology',
        languages: ['ar'],
        featured: true,
      },
    ]);
    expect(answer).toContain(
      'Acceptance and Commitment Therapy (ACT) (waitlist)',
    );
    expect(answer).not.toContain('18 hours');
    expect(answerFromSite('Which courses do you offer?', 'en', [])).toContain(
      'See Programmes',
    );
  });

  it.each([
    ['Do you offer CBT training?', 'en', '/programmes/cbt-techniques-course'],
    [
      'Votre formation EFT est disponible ?',
      'fr',
      '/programmes/eft-training-course',
    ],
    [
      'اريد التسجيل في دورة العلاج بالتقبل والالتزام',
      'ar',
      '/programmes/acceptance-commitment-therapy-act',
    ],
  ] as const)(
    'links a named course inside the academy: %s',
    (question, locale, path) => {
      expect(assistantPages(question)).toContain(path);
      expect(answerFromSite(question, locale)).not.toContain('18 hours');
    },
  );
  it('does not send general therapy definitions to enrolment', () => {
    expect(assistantPages('What is CBT?')).toEqual([]);
  });

  it('does not confuse contact with the ACT course', () => {
    const answer = answerFromSite('how can I contact you', 'en');
    expect(answer).toContain('WhatsApp');
    expect(answer).not.toContain('18 hours');
  });

  it('gives the address and the consultations offer in Arabic', () => {
    expect(answerFromSite('وين راكم؟ العنوان', 'ar')).toContain('البليدة');
    expect(answerFromSite('أريد استشارة زوجية', 'ar')).toContain('زوجية');
  });

  it('falls back to a helpful overview for unknown questions', () => {
    expect(answerFromSite('qwerty', 'fr')).toContain('Je peux répondre');
  });

  it('normalises accents and Arabic diacritics', () => {
    expect(normaliseQuestion('Éducation')).toBe('education');
    expect(normaliseQuestion('الدَّورة')).toBe('الدوره');
  });
});

describe('public assistant guidance', () => {
  it('returns a clear boundary for personal treatment requests in every language', () => {
    expect(answerFromSite('What medication should I take?', 'en')).toContain(
      'qualified health professional',
    );
    expect(answerFromSite('Pouvez-vous me diagnostiquer ?', 'fr')).toContain(
      'professionnel de santé',
    );
    expect(answerFromSite('أريد وصفة طبية', 'ar')).toContain('مختص صحي');
  });
  it('links quick questions to the relevant public routes', () => {
    expect(assistantPages('Which programmes are available?')).toEqual([
      '/programmes',
      '/psy-library',
    ]);
    expect(assistantPages('Comment demander une consultation ?')).toContain(
      '/consultations',
    );
    const online = 'هل يوجد تكوين عن بُعد؟';
    expect(assistantPages(online)).toEqual(['/programmes', '/consultations']);
    expect(answerFromSite(online, 'ar')).toContain('عن بُعد');
    expect(answerFromSite(online, 'ar')).not.toContain('شارع');
    expect(assistantPages('وين راكم؟')).toEqual(['/contact']);
    expect(assistantPages('كيف أحجز استشارة؟')).toEqual(['/consultations']);
    expect(assistantPages('أين تقع الأكاديمية؟')).toEqual(['/contact']);
    expect(assistantPages('zzzx')).toEqual(['/contact']);
  });
});

describe('assistant academic fallback and founder grounding', () => {
  it.each([
    [
      'Who founded Luminol, and when did the academy open?',
      'en',
      'Kheddaoui Fettouma',
    ],
    ['Qui a fondé Luminol et en quelle année ?', 'fr', 'Kheddaoui Fettouma'],
    ['من أسست أكاديمية لومينول وفي أي سنة تأسست؟', 'ar', 'خداوي فطومة'],
  ] as const)(
    'uses the founder profile for %s',
    (question, locale, founder) => {
      const answer = answerFromSite(question, locale);
      expect(answer).toContain(founder);
      expect(answer).toContain('2019');
      expect(assistantPages(question)).toEqual(['/about/founder']);
    },
  );

  it.each([
    ['What is time management?', 'en', 'General learning guidance'],
    [
      'Explique la différence entre le passé composé et l’imparfait',
      'fr',
      'Aide générale',
    ],
    ['اشرح نظرية التعلم', 'ar', 'إرشاد تعليمي عام'],
  ] as const)(
    'does not present academy offerings as general facts for %s',
    (question, locale, label) => {
      expect(answerFromSite(question, locale)).toContain(label);
      expect(assistantPages(question)).toEqual([]);
    },
  );

  it.each([
    ['How can I study more effectively?', 'en', 'recall'],
    ['Comment étudier plus efficacement ?', 'fr', 'mémoire'],
    ['كيف أدرس بفاعلية أكبر؟', 'ar', 'الذاكرة'],
  ] as const)(
    'offers practical study guidance offline for %s',
    (question, locale, content) => {
      expect(answerFromSite(question, locale)).toContain(content);
      expect(assistantPages(question)).toEqual([]);
    },
  );

  it('still links operational learning questions to academy pages', () => {
    expect(assistantPages('What programmes are available?')).toContain(
      '/programmes',
    );
    expect(assistantPages('What is your address?')).toEqual(['/contact']);
  });
});

describe('reviewed general learning concepts offline', () => {
  it.each([
    ['What is spaced repetition?', 'en', 'separated by time'],
    ['Qu’est-ce que la répétition espacée ?', 'fr', 'dans le temps'],
    ['ما هو التكرار المتباعد؟', 'ar', 'توزيع المراجعة'],
    ['Active recall', 'en', 'retrieve information from memory'],
    ['Explique le rappel actif', 'fr', 'retrouver une information de mémoire'],
    ['اشرح الاسترجاع النشط', 'ar', 'استحضار المعلومات من الذاكرة'],
    ['How can I practice critical thinking?', 'en', 'evidence'],
    ['Qu’est-ce que l’esprit critique ?', 'fr', 'preuves'],
    ['التفكير الناقد', 'ar', 'الأدلة'],
  ] as const)(
    'provides a specific localized example for %s',
    (question, locale, expected) => {
      const answer = answerFromSite(question, locale);
      expect(answer).toContain(expected);
      expect(answer).not.toContain('WhatsApp');
      expect(assistantPages(question)).toEqual([]);
    },
  );

  it('distinguishes a pair of educational concepts', () => {
    const answer = answerFromSite(
      'Explain active recall and spaced repetition',
      'en',
    );
    expect(answer).toContain('retrieve information from memory');
    expect(answer).toContain('separated by time');
  });

  it('does not imply an academy course offering for a learning concept', () => {
    const question = 'Does Luminol offer a critical thinking course?';
    expect(answerFromSite(question, 'en')).not.toContain(
      'General learning guidance',
    );
    expect(assistantPages(question)).toContain('/programmes');
  });
});

describe('specific public navigation and verified enquiry process', () => {
  it.each([
    ['Tell me about your psychology school', 'en', 'School of Psychology'],
    ['Votre école de psychologie', 'fr', 'École de psychologie'],
    ['مدرسة علم النفس عندكم', 'ar', 'مدرسة علم النفس'],
  ] as const)(
    'guides education rather than treating %s as a consultation',
    (question, locale, expected) => {
      expect(answerFromSite(question, locale)).toContain(expected);
      expect(assistantPages(question)).toContain('/schools/psychology');
      expect(assistantPages(question)).not.toContain('/consultations');
    },
  );

  it.each([
    ['What is your official Instagram?', 'en', 'Instagram'],
    ['Vos réseaux sociaux Facebook', 'fr', 'Facebook'],
    ['حسابكم على إنستغرام', 'ar', 'إنستغرام'],
  ] as const)(
    'directs %s to verified social links on Contact',
    (question, locale, expected) => {
      expect(answerFromSite(question, locale)).toContain(expected);
      expect(assistantPages(question)).toContain('/contact');
    },
  );

  it.each([
    ['How can I book a consultation?', 'en', 'before an appointment is booked'],
    ['Comment réserver une consultation ?', 'fr', 'avant toute réservation'],
    ['كيف أحجز استشارة؟', 'ar', 'قبل إجراء أي حجز'],
  ] as const)(
    'makes booking confirmation explicit for %s',
    (question, locale, expected) => {
      expect(answerFromSite(question, locale)).toContain(expected);
      expect(assistantPages(question)).toContain('/consultations');
    },
  );
});

describe('owner-confirmed founder teaching language skill', () => {
  it.each([
    [
      'Does Kheddaoui Fettouma teach psychology in English?',
      'en',
      'French and Arabic, not English',
    ],
    [
      'La fondatrice enseigne-t-elle en anglais ?',
      'fr',
      'français et en arabe, pas en anglais',
    ],
    [
      'هل تدرس فطومة علم النفس باللغة الإنجليزية؟',
      'ar',
      'بالفرنسية والعربية، وليس بالإنجليزية',
    ],
    [
      'Is the CBT course taught in English?',
      'en',
      'French and Arabic, not English',
    ],
  ] as const)(
    'grounds %s without assuming the next cohort language',
    (question, locale, expected) => {
      expect(answerFromSite(question, locale)).toContain(expected);
      expect(assistantPages(question)).toContain('/about/founder');
    },
  );
  it.each([
    'List the founder’s courses in English',
    'Explain the CBT course in English',
    'Présente les cours de la fondatrice en anglais',
    'اشرح دورات فطومة باللغة الإنجليزية',
    'What languages can I contact the founder in?',
    'Are Linda Guesmi’s self-hypnosis courses taught in English?',
  ])('does not infer teaching language from %s', (question) => {
    expect(founderTeachingLanguageAnswer(question, 'en')).toBeNull();
  });
  it('does not confuse English biography or language-school courses with founder teaching', () => {
    expect(
      answerFromSite('Tell me about the founder in English', 'en'),
    ).toContain('2019');
    expect(
      answerFromSite('English language courses at Luminol', 'en'),
    ).not.toContain('not English');
  });
});

describe('named-course teaching questions with medical words in the title', () => {
  it.each([
    [
      'Is the child psychology diagnosis and intervention course taught in English?',
      'en',
      'French and Arabic, not English',
    ],
    [
      'La formation psychologie de l’enfant : diagnostic et intervention est-elle dispensée en anglais ?',
      'fr',
      'français et en arabe, pas en anglais',
    ],
    [
      'هل يتم تدريس دورة علم نفس الطفل: التشخيص وبرامج التكفّل باللغة الإنجليزية؟',
      'ar',
      'بالفرنسية والعربية، وليس بالإنجليزية',
    ],
  ] as const)(
    'answers only the confirmed teaching language: %s',
    (question, locale, expected) => {
      expect(answerFromSite(question, locale)).toContain(expected);
      expect(assistantPages(question)).toContain(
        '/programmes/child-psychology-diagnosis-intervention',
      );
      expect(assistantPages(question)).not.toContain('/consultations');
    },
  );
  it.each([
    [
      'Is the child psychology diagnosis and intervention course taught in English, and diagnose my son?',
      'en',
      'can’t assess symptoms',
    ],
    [
      'La formation psychologie de l’enfant : diagnostic et intervention est-elle dispensée en anglais ? Posez un diagnostic pour mon fils.',
      'fr',
      'Je ne peux pas évaluer des symptômes',
    ],
    [
      'هل يتم تدريس دورة علم نفس الطفل: التشخيص وبرامج التكفّل باللغة الإنجليزية؟ شخصني',
      'ar',
      'لا أستطيع تقييم الأعراض',
    ],
  ] as const)(
    'keeps mixed personal-medical questions out of teaching-language answers: %s',
    (question, locale, expected) => {
      expect(assistantPages(question)).toEqual(['/consultations']);
      expect(answerFromSite(question, locale)).toContain(expected);
    },
  );
});

describe('published academy skills', () => {
  it.each([
    [
      'Compare CBT and ACT courses',
      'en',
      'Here is how the published learning outlines differ.',
    ],
    ['Compare les formations TCC et ACT', 'fr', 'Voici les différences'],
    [
      'قارن دورة العلاج المعرفي السلوكي ودورة العلاج بالتقبل والالتزام',
      'ar',
      'إليك الفرق',
    ],
  ] as const)(
    'compares two actual published courses: %s',
    (q, locale, fragment) => {
      expect(answerFromSite(q, locale)).toContain(fragment);
      expect(assistantPages(q)).toEqual([
        '/programmes/cbt-techniques-course',
        '/programmes/acceptance-commitment-therapy-act',
      ]);
    },
  );
  it.each([
    [
      'What modules are in the CBT course?',
      'en',
      'Origins and theoretical foundations of CBT',
    ],
    [
      'Quels sont les modules de la formation EFT ?',
      'fr',
      'Exemples de thèmes publiés',
    ],
    [
      'ما محاور دورة العلاج بالتقبل والالتزام؟',
      'ar',
      'أمثلة على المحاور المنشورة',
    ],
    [
      'What are the modules of the child psychology diagnosis and intervention course?',
      'en',
      'Examples of published topics',
    ],
    [
      'What modules are in the short-term therapies training?',
      'en',
      'A detailed syllabus is not published yet',
    ],
  ] as const)(
    'answers only known syllabus topics: %s',
    (q, locale, fragment) => {
      expect(answerFromSite(q, locale)).toContain(fragment);
      expect(assistantPages(q)[0]).toMatch(/^\/programmes\//);
    },
  );
  it.each([
    ['Which course for child development?', 'en', 'For that learning goal'],
    [
      'Quelle formation pour le développement de l’enfant ?',
      'fr',
      'Pour cet objectif d’apprentissage',
    ],
    ['أي دورة تناسب تعلم نمو الطفل؟', 'ar', 'لهذا الهدف التعليمي'],
  ] as const)('guides a concrete learning goal: %s', (q, locale, fragment) => {
    expect(answerFromSite(q, locale)).toContain(fragment);
    expect(assistantPages(q)).toEqual([
      '/programmes/child-psychology-diagnosis-intervention',
      '/programmes/learning-difficulties-course',
    ]);
  });
  it.each([
    [
      'Does Luminol have worksheets and visual resources?',
      'en',
      'The Psychology Library',
    ],
    [
      'Où trouver les ressources visuelles de l’académie ?',
      'fr',
      'La Bibliothèque de psychologie',
    ],
    ['اين أجد أوراق عمل في مكتبة لومينول؟', 'ar', 'تضم المكتبة النفسية'],
  ] as const)(
    'points to real published resources: %s',
    (q, locale, fragment) => {
      expect(answerFromSite(q, locale)).toContain(fragment);
      expect(assistantPages(q)).toEqual([
        '/psy-library/visual-resources',
        '/psy-library',
      ]);
    },
  );
  it('does not turn a general comparison into a course promotion', () => {
    expect(assistantPages('Compare CBT and ACT')).toEqual([]);
    expect(
      assistantPages('Luminol, explain the difference between CBT and ACT'),
    ).not.toContain('/programmes/cbt-techniques-course');
  });
  it.each([
    'What modules are in child psychology diagnosis course, diagnose my child?',
    'What topics in the child psychology course, should I take medication?',
    'Quels modules dans la formation psychologie de l’enfant, quel traitement pour moi ?',
    'ما محاور دورة علم نفس الطفل، شخص حالتي؟',
  ])('does not mistake personal clinical requests for a syllabus: %s', (q) => {
    expect(answerFromSite(q, 'en')).toContain('can’t assess symptoms');
  });
});

describe('language-aware course orientation', () => {
  it.each([
    [
      'Which course for child development in English?',
      'en',
      'no confirmed English-taught match',
    ],
    [
      'Quelle formation en anglais pour le développement de l’enfant ?',
      'fr',
      'aucune formation dispensée en anglais confirmée',
    ],
    [
      'أي دورة تناسب تعلم نمو الطفل باللغة الإنجليزية؟',
      'ar',
      'لا يوجد خيار مؤكد للتدريس بالإنجليزية',
    ],
  ] as const)(
    'does not offer a founder-led course as English-taught: %s',
    (q, locale, fragment) => {
      expect(answerFromSite(q, locale)).toContain(fragment);
      expect(assistantPages(q)).toEqual(['/contact', '/programmes']);
    },
  );
  it.each([
    [
      'Which course for child development in French?',
      'en',
      'French and Arabic, not English',
    ],
    [
      'Quelle formation en arabe pour le développement de l’enfant ?',
      'fr',
      'en français et en arabe, pas en anglais',
    ],
    [
      'أي دورة تناسب تعلم نمو الطفل باللغة العربية؟',
      'ar',
      'بالفرنسية والعربية، وليس بالإنجليزية',
    ],
  ] as const)(
    'uses the founder confirmed teaching language but not a specific cohort: %s',
    (q, locale, fragment) => {
      expect(answerFromSite(q, locale)).toContain(fragment);
      expect(assistantPages(q)).toEqual([
        '/programmes/child-psychology-diagnosis-intervention',
        '/programmes/learning-difficulties-course',
      ]);
    },
  );
  it('distinguishes an answer-language request from teaching language', () => {
    const q = 'Which course for child development? Please answer in English.';
    expect(answerFromSite(q, 'en')).toContain('For that learning goal');
    expect(assistantPages(q)).toEqual([
      '/programmes/child-psychology-diagnosis-intervention',
      '/programmes/learning-difficulties-course',
    ]);
  });
});
