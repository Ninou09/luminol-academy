import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { LearnerAccountReference } from './learner-account-reference';
const ref = 'c' + 'a'.repeat(24);
describe('reference card', () => {
  it.each(['en', 'fr', 'ar'] as const)(
    'renders only the private value as readonly LTR (%s)',
    (locale) => {
      const html = renderToStaticMarkup(
        <LearnerAccountReference locale={locale} reference={ref} />,
      );
      expect(html).toContain(ref);
      expect(html.toLowerCase()).toContain('readonly');
      expect(html).toContain('dir="ltr"');
      expect(html).not.toContain('mailto:');
      expect(html).not.toContain('href=');
    },
  );
});
