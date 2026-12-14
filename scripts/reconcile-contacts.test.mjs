import { expect, test } from 'vitest';
import { reconcile } from '../packages/database/scripts/reconcile-contacts.mjs';
const a = { email: 'a@example.test', phone: '0555 01 0001', consent: 1 };
const b = {
  email: 'A@example.test',
  phone: '+213555010001',
  consent: true,
  archived: false,
};
test('identity review is repeatable and contains counts only', () => {
  const expected = {
    unidentified: 0,
    ambiguous: 0,
    newCandidate: 0,
    review: 0,
    matched: 1,
  };
  expect(reconcile([a], [b])).toEqual(expected);
  expect(reconcile([a], [b])).toEqual(expected);
  expect(reconcile([a], []).newCandidate).toBe(1);
  expect(reconcile([{ ...a, email: null, phone: '' }], []).unidentified).toBe(
    1,
  );
});
test('shared identifiers and conflicts are never treated as matches', () => {
  expect(reconcile([a, a], [b]).ambiguous).toBe(2);
  expect(reconcile([a], [b, { ...b, email: null }]).ambiguous).toBe(1);
  for (const client of [
    { ...b, consent: false },
    { ...b, archived: true },
    { ...b, phone: null },
  ]) {
    expect(reconcile([a], [client]).review).toBe(1);
  }
  expect(reconcile([{ ...a, consent: 0 }], [b]).review).toBe(1);
  expect(() => reconcile([{ ...a, consent: 'yes' }], [b])).toThrow();
});

import { planContacts } from '../packages/database/scripts/stage-contacts.mjs';
test('stage only reviewed unambiguous contacts, without copying permission or notes', () => {
  const row = {
    ...a,
    id: 1,
    name: 'Example',
    guardian: '',
    language: 'English',
    notes: 'private',
  };
  const batch = planContacts([row], [], [1]);
  expect(batch).toEqual([
    { name: 'Example', locale: 'en', email: a.email, phone: '+213555010001' },
  ]);
  expect(planContacts([row], batch, [1])).toEqual([]);
  expect(planContacts([row, { ...row, id: 2, email: '' }], [], [1])).toEqual(
    [],
  );
  for (const overrides of [
    { guardian: 'Guardian' },
    { consent: 0 },
    { phone: 'invalid' },
    { language: 'unknown' },
  ])
    expect(planContacts([{ ...row, ...overrides }], [], [1])).toEqual([]);
  expect(() => planContacts([row], [], [2])).toThrow();
  expect(() => planContacts([row], [], [1, 1])).toThrow();
});
