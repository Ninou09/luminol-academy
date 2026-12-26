import { readFile } from 'node:fs/promises';

import { describe, expect, it } from 'vitest';

import { schoolAnswerHref, schoolAnswers } from './school-answers';

const locales = ['en', 'fr', 'ar'] as const;
const schools = ['psychology', 'languages', 'training'] as const;

describe('school question and answer content', () => {
  it.each(schools)(
    'has localized questions, answers and actionable links for %s',
    (school) => {
      const titles = new Set<string>();
      const questionSets = new Set<string>();
      for (const locale of locales) {
        const copy = schoolAnswers[school][locale];
        expect(copy.title).not.toBe('');
        titles.add(copy.title);
        expect(copy.items).toHaveLength(3);
        questionSets.add(copy.items.map((item) => item.question).join('\n'));
        expect(new Set(copy.items.map((item) => item.question)).size).toBe(3);
        for (const item of copy.items) {
          expect(item.question.trim()).not.toBe('');
          expect(item.answer.trim()).not.toBe('');
          expect(item.action.trim()).not.toBe('');
          const href = schoolAnswerHref(locale, school, item.destination);
          const allowed = [
            `/${locale}/programmes?school=${school}`,
            `/${locale}/contact?school=${school}#contact-form`,
            ...(school === 'psychology'
              ? [`/${locale}/consultations`, `/${locale}/psy-library`]
              : []),
          ];
          expect(allowed).toContain(href);
          if (locale === 'ar') {
            expect(item.question).toMatch(/[\u0600-\u06ff]/u);
            expect(item.answer).toMatch(/[\u0600-\u06ff]/u);
            expect(item.action).toMatch(/[\u0600-\u06ff]/u);
          }
        }
      }
      expect(titles.size).toBe(3);
      expect(questionSets.size).toBe(3);
    },
  );

  it.each(locales)(
    'preserves all school-specific enquiry destinations in %s',
    (locale) => {
      expect(
        schoolAnswers.psychology[locale].items.map((item) => item.destination),
      ).toEqual(['consultations', 'catalogue', 'library']);
      expect(
        schoolAnswers.languages[locale].items.map((item) => item.destination),
      ).toEqual(['catalogue', 'catalogue', 'contact']);
      expect(
        schoolAnswers.training[locale].items.map((item) => item.destination),
      ).toEqual(['contact', 'catalogue', 'contact']);
    },
  );

  it('renders native server-side, keyboard-accessible questions and answers', async () => {
    const component = await readFile(
      new URL('./school-answer-section.tsx', import.meta.url),
      'utf8',
    );
    const page = await readFile(new URL('./page.tsx', import.meta.url), 'utf8');
    expect(component).not.toContain('use client');
    expect(component).toContain('aria-labelledby="school-answers-title"');
    expect(component).toContain('lang={locale}');
    expect(component).toContain('dir={getLocaleDirection(locale)}');
    expect(component).toContain('<h2 id="school-answers-title">');
    expect(component).toContain('<h3>');
    expect(component).toContain('<span>{item.question}</span>');
    expect(component).toContain('<summary>');
    expect(component).toContain('<p>{item.answer}</p>');
    expect(component).toContain(
      'href={schoolAnswerHref(locale, school, item.destination)}',
    );
    expect(component).toContain('<details');
    expect(component).toContain('open={index === 0}');
    expect(page).toContain(
      '<SchoolAnswerSection locale={locale} school={slug} />',
    );
  });
});
