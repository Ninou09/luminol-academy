import { expect, it } from 'vitest';
import { getOutlineVariants, publishedCohortDate } from './catalogue-facts';

it('keeps hours scoped to the delivery format in the underlying outline', () => {
  expect(getOutlineVariants('schema-therapy-course', 'en')).toEqual([
    { mode: 'IN_PERSON', label: 'In person', duration: '18 hours' },
    { mode: 'ONLINE', label: 'Online', duration: null },
  ]);
  expect(getOutlineVariants('effective-parenting-program', 'en')).toEqual([
    { mode: 'ONLINE', label: 'Online', duration: null },
  ]);
});

it('uses the academy timezone when deciding whether a cohort date is still current', () => {
  const start = new Date('2027-01-03T23:15:00Z');
  expect(publishedCohortDate('2027-01-03', start)).toBeNull();
  expect(publishedCohortDate('2027-01-04', start)).toBe('2027-01-04');
  expect(publishedCohortDate(undefined, start)).toBeNull();
});
