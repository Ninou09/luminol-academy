import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { StudentCatalogue } from './student-catalogue';
import { getStudentCatalogue } from '../lib/catalogue';
import type { CatalogueSection } from '../lib/catalogue-navigation';

vi.mock('next/link', () => ({
  default: (props: React.ComponentProps<'a'>) => <a {...props} />,
}));

function render(
  section: CatalogueSection,
  accessibleCourseSlugs: string[] = [],
) {
  return renderToStaticMarkup(
    <StudentCatalogue
      locale="en"
      section={section}
      accessibleCourseSlugs={accessibleCourseSlugs}
    />,
  );
}

describe('catalogue sections', () => {
  it('overview is limited to four destination cards', () => {
    const html = render('overview');
    expect(html.match(/data-school=/g)).toHaveLength(4);
    expect(html).not.toContain('data-catalogue-programme');
    for (const section of ['psychology', 'languages', 'training', 'events']) {
      expect(html).toContain('/en/catalogue?section=' + section);
    }
  });
  it('only renders entries in the selected school', () => {
    const catalogue = getStudentCatalogue('en');
    for (const section of ['psychology', 'training', 'languages'] as const) {
      const html = render(section);
      for (const programme of catalogue.programmes) {
        expect(
          html.includes('data-catalogue-programme="' + programme.slug + '"'),
        ).toBe(programme.school === section);
      }
    }
    expect(render('events')).not.toContain('data-catalogue-programme');
  });
  it('only enables ordinary programme enquiries when the feature is configured', () => {
    const html = renderToStaticMarkup(
      <StudentCatalogue locale="en" section="psychology" requestEnabled />,
    );
    expect(html).toContain('/en/requests?programme=cbt-techniques-course');
    expect(html).not.toContain('/en/requests?programme=self-hypnosis');
    expect(render('psychology')).not.toContain('/en/requests?programme=');
    const training = renderToStaticMarkup(
      <StudentCatalogue locale="en" section="training" requestEnabled />,
    );
    expect(training).not.toContain(
      '/en/requests?programme=short-term-therapies',
    );
  });
  it('only links confirmed exact courses and keeps public details', () => {
    const slug = 'acceptance-commitment-therapy-act';
    expect(render('psychology')).not.toContain('/en/courses/' + slug);
    const confirmed = render('psychology', [slug]);
    expect(confirmed).toContain('/en/courses/' + slug);
    expect(confirmed).toContain('/en/programmes/' + slug);
    expect(confirmed.match(/href="\/en\/courses\//g)).toHaveLength(1);
  });
  it.each(['en', 'fr', 'ar'] as const)(
    'selects the section in each locale: %s',
    (locale) => {
      const html = renderToStaticMarkup(
        <StudentCatalogue locale={locale} section="training" />,
      );
      expect(html).toContain(
        'href="/' + locale + '/catalogue?section=training" aria-current="page"',
      );
    },
  );
});
