import { expect, it } from 'vitest';
import { suggestedCourses, type SchoolSummary } from './school-quiz';

it('only suggests published matches for an explicit delivery preference', () => {
  const school: SchoolSummary = {
    slug: 'training',
    name: 'Training',
    promise: '',
    suggestions: [
      { title: 'Unconfirmed', path: '/unconfirmed', formats: [] },
      { title: 'On site', path: '/on-site', formats: ['IN_PERSON'] },
    ],
  };
  expect(suggestedCourses(school, 'ONLINE')).toEqual([]);
  expect(suggestedCourses(school, 'IN_PERSON').map((x) => x.title)).toEqual([
    'On site',
  ]);
  expect(suggestedCourses(school, 'either')).toHaveLength(2);
});
