import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { StudentEnrollments } from './student-enrollments';
import { StudentOverview } from './student-overview';
import type { LearnerCourse, LearnerDashboard } from '../lib/dashboard';

vi.mock('next/link', () => ({
  default: (props: React.ComponentProps<'a'>) => <a {...props} />,
}));
const now = new Date('2026-12-27T00:00:00Z');
const base: LearnerCourse = {
  id: 'course',
  enrollmentId: 'enrollment',
  slug: 'course',
  title: 'Course',
  status: 'ACTIVE',
  progress: 10,
  completedLessons: 1,
  totalLessons: 10,
  enrolledAt: now,
  lastActivityAt: null,
  expiresAt: null,
  coursePublished: true,
};

describe('student course experience', () => {
  it('does not link lessons for pending, expired or unpublished courses', () => {
    const html = renderToStaticMarkup(
      <StudentEnrollments
        locale="en"
        now={now}
        courses={[
          {
            ...base,
            enrollmentId: 'pending',
            slug: 'pending',
            status: 'PENDING',
          },
          { ...base, enrollmentId: 'expired', slug: 'expired', expiresAt: now },
          {
            ...base,
            enrollmentId: 'hidden',
            slug: 'hidden',
            coursePublished: false,
          },
          base,
        ]}
      />,
    );
    expect(html).toContain('Awaiting confirmation');
    expect(html).toContain('Access unavailable');
    expect(html).toContain('href="/en/courses/course"');
    for (const slug of ['pending', 'expired', 'hidden'])
      expect(html).not.toContain('href="/en/courses/' + slug + '"');
  });
  it('shows confirmation rather than sending the pending student back to the catalogue', () => {
    const dashboard: LearnerDashboard = {
      courses: [{ ...base, status: 'PENDING' }],
      certificates: [],
      summary: {
        activeCourses: 0,
        completedCourses: 0,
        validCertificates: 0,
        averageProgress: 0,
      },
    };
    const html = renderToStaticMarkup(
      <StudentOverview locale="en" now={now} dashboard={dashboard} />,
    );
    expect(html).toContain('Your enrolment is awaiting confirmation');
    expect(html).toContain('href="/en/courses"');
    expect(html).not.toContain('href="/en/courses/course"');
  });
  it.each(['en', 'fr', 'ar'] as const)(
    'shows a real empty state and catalogue link (%s)',
    (locale) => {
      const html = renderToStaticMarkup(
        <StudentEnrollments locale={locale} now={now} courses={[]} />,
      );
      expect(html).toContain('href="/' + locale + '/catalogue"');
      expect(html).not.toContain('data-status=');
    },
  );
});

it.each(['EN', 'FR', 'AR'] as const)(
  'existing inaccessible/completed courses remain visible as next action %s',
  (lang) => {
    const locale = lang.toLowerCase() as 'en' | 'fr' | 'ar';
    for (const course of [
      { ...base, expiresAt: now },
      { ...base, coursePublished: false },
      { ...base, status: 'COMPLETED' as const },
    ]) {
      const dashboard: LearnerDashboard = {
        courses: [course],
        certificates: [],
        summary: {
          activeCourses: 0,
          completedCourses: 0,
          validCertificates: 0,
          averageProgress: 0,
        },
      };
      const html = renderToStaticMarkup(
        <StudentOverview locale={locale} now={now} dashboard={dashboard} />,
      );
      expect(html).toContain('href="/' + locale + '/courses"');
      expect(html).not.toContain('href="/' + locale + '/catalogue"');
    }
  },
);

it.each([
  ['en', 'Enrolment cancelled'],
  ['fr', 'Inscription annulée'],
  ['ar', 'تم إلغاء التسجيل'],
] as const)(
  'shows withdrawn-only history without course access in %s',
  (locale, label) => {
    const course = { ...base, status: 'CANCELLED' as const };
    const courseHtml = renderToStaticMarkup(
      <StudentEnrollments locale={locale} now={now} courses={[course]} />,
    );
    expect(courseHtml).toContain(label);
    expect(courseHtml).toContain('data-status="unavailable"');
    expect(courseHtml).toContain('href="/' + locale + '/support"');
    expect(courseHtml).not.toContain('href="/' + locale + '/courses/course"');
    const dashboard: LearnerDashboard = {
      courses: [course],
      certificates: [],
      summary: {
        activeCourses: 0,
        completedCourses: 0,
        validCertificates: 0,
        averageProgress: 0,
      },
    };
    const overviewHtml = renderToStaticMarkup(
      <StudentOverview locale={locale} now={now} dashboard={dashboard} />,
    );
    expect(overviewHtml).toContain('href="/' + locale + '/courses"');
    expect(overviewHtml).not.toContain('href="/' + locale + '/catalogue"');
  },
);
