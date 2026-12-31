// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Locale } from '@luminol/localization';

const mocks = vi.hoisted(() => ({
  locale: vi.fn(),
  course: vi.fn(),
  lesson: vi.fn(),
  complete: vi.fn(),
}));
vi.mock('@luminol/auth', () => ({
  requireUser: async () => ({ id: 'synthetic-learner' }),
}));
vi.mock('../lib/request-locale', () => ({
  getPortalRequestLocale: mocks.locale,
}));
vi.mock('../lib/course.server', () => ({
  getLearnerCourse: mocks.course,
  getLearnerLesson: mocks.lesson,
}));
vi.mock('../app/courses/[slug]/actions', () => ({
  completeLesson: mocks.complete,
}));
vi.mock('./portal-header', () => ({ PortalHeader: () => null }));
vi.mock('next/link', () => ({
  default: ({ children, ...props }: React.ComponentProps<'a'>) => (
    <a {...props}>{children}</a>
  ),
}));
vi.mock('next/navigation', () => ({
  notFound: () => {
    throw Error('unexpected not found');
  },
}));

import CoursePage from '../app/courses/[slug]/page';
import LessonPage from '../app/courses/[slug]/lessons/[lessonSlug]/page';
import { getPortalCopy } from '../lib/portal-localization';

const lesson = {
  id: 'lesson-one',
  slug: 'lesson-one',
  title: 'Synthetic lesson',
  type: 'ARTICLE',
  status: 'NOT_STARTED',
  durationMinutes: 10,
  summary: null,
  contentUrl: null,
};
const next = { ...lesson, id: 'lesson-two', slug: 'lesson-two' };
const courseModule = {
  id: 'module-one',
  title: 'Synthetic module',
  position: 1,
  description: null,
  lessons: [lesson, next],
};
const course = {
  id: 'course-one',
  slug: 'course-one',
  title: 'Synthetic course',
  modules: [courseModule],
};
const progress = { completedLessons: 0, totalLessons: 2, percentage: 0 };
const navigation = { position: 1, total: 2, previous: null, next };

let container: HTMLDivElement;
let root: ReturnType<typeof createRoot>;
let finish: (() => void) | undefined;
beforeEach(() => {
  vi.resetAllMocks();
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  mocks.course.mockResolvedValue({
    status: 'ACTIVE',
    course,
    progress,
    nextLesson: lesson,
  });
  mocks.lesson.mockResolvedValue({
    enrollmentStatus: 'ACTIVE',
    course,
    module: courseModule,
    lesson,
    navigation,
    progress,
  });
  mocks.complete.mockImplementation(
    () =>
      new Promise<void>((resolve) => {
        finish = resolve;
      }),
  );
});
afterEach(async () => {
  await act(async () => {
    finish?.();
  });
  finish = undefined;
  await act(() => root.unmount());
  container.remove();
});

const cases = [
  ['en', 'Saving progress…'],
  ['fr', 'Enregistrement de la progression…'],
  ['ar', 'جارٍ حفظ التقدّم…'],
] as const satisfies readonly (readonly [Locale, string])[];

describe('lesson completion in the actual course and lesson surfaces', () => {
  for (const [locale, pendingLabel] of cases) {
    for (const surface of ['course', 'lesson'] as const) {
      it(`prevents a second submit and announces pending progress (${surface}, ${locale})`, async () => {
        mocks.locale.mockResolvedValue(locale);
        const copy = getPortalCopy(locale);
        const element =
          surface === 'course'
            ? await CoursePage({
                params: Promise.resolve({ slug: course.slug }),
              })
            : await LessonPage({
                params: Promise.resolve({
                  slug: course.slug,
                  lessonSlug: lesson.slug,
                }),
              });
        await act(() => root.render(element));
        const buttons = Array.from(
          container.querySelectorAll<HTMLButtonElement>('form button'),
        );
        const button = buttons[0]!;
        const label =
          surface === 'course'
            ? copy.course.markComplete
            : copy.lesson.completeContinue;
        expect(button.textContent).toBe(label);
        expect(button.disabled).toBe(false);

        await act(async () => button.click());
        expect(mocks.complete).toHaveBeenCalledTimes(1);
        expect(mocks.complete.mock.calls[0]?.[0].get('lessonId')).toBe(
          lesson.id,
        );
        expect(mocks.complete.mock.calls[0]?.[0].get('redirectTo')).toBe(
          surface === 'course'
            ? null
            : '/courses/course-one/lessons/lesson-two',
        );
        expect(button.disabled).toBe(true);
        expect(button.getAttribute('aria-busy')).toBe('true');
        expect(button.textContent).toBe(pendingLabel);
        expect(
          button.closest('form')?.querySelector('[role=status]')?.textContent,
        ).toBe(pendingLabel);
        if (surface === 'course') expect(buttons[1]?.disabled).toBe(false);
        await act(async () => button.click());
        expect(mocks.complete).toHaveBeenCalledTimes(1);

        await act(async () => finish?.());
        expect(button.disabled).toBe(false);
        expect(button.textContent).toBe(label);
        expect(
          button.closest('form')?.querySelector('[role=status]')?.textContent,
        ).toBe('');
      });
    }
  }
});
