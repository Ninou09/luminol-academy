import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { db } from '@luminol/database';

const fixture = vi.hoisted(() => ({
  prefix: 'lesson-retry-test-' + process.pid + '-' + Date.now(),
}));
vi.mock('@luminol/auth', () => ({
  requireUser: async () => ({ id: fixture.prefix + '-learner' }),
  AuthorizationError: class AuthorizationError extends Error {},
}));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));

import { completeLesson } from '../app/courses/[slug]/actions';

const learnerId = fixture.prefix + '-learner';
const courseId = fixture.prefix + '-course';
const moduleId = fixture.prefix + '-module';
const lessonA = fixture.prefix + '-a';
const lessonB = fixture.prefix + '-b';
const enrollmentId = fixture.prefix + '-enrollment';
const key = (lessonId: string) => ({
  userId_courseId_lessonId: { userId: learnerId, courseId, lessonId },
});
const originalDate = new Date('2026-01-03T08:30:00.000Z');

function isIsolatedTestDatabase() {
  const test = process.env.TEST_DATABASE_URL;
  if (!test || test !== process.env.DATABASE_URL) return false;
  try {
    const url = new URL(test);
    return (
      ['postgresql:', 'postgres:'].includes(url.protocol) &&
      ['localhost', '127.0.0.1'].includes(url.hostname)
    );
  } catch {
    return false;
  }
}
const suite = isIsolatedTestDatabase() ? describe : describe.skip;

function form(lessonId: string) {
  const data = new FormData();
  data.set('lessonId', lessonId);
  return data;
}

suite('lesson retry against isolated PostgreSQL', () => {
  beforeAll(async () => {
    await db.user.create({
      data: {
        id: learnerId,
        clerkId: learnerId,
        email: learnerId + '@example.test',
      },
    });
    await db.course.create({
      data: {
        id: courseId,
        sanityId: courseId,
        slug: courseId,
        title: 'Synthetic lesson retry course',
        published: true,
      },
    });
    await db.courseModule.create({
      data: {
        id: moduleId,
        courseId,
        title: 'Synthetic module',
        position: 1,
        published: true,
      },
    });
    await db.lesson.createMany({
      data: [lessonA, lessonB].map((id, index) => ({
        id,
        moduleId,
        slug: id,
        title: 'Synthetic lesson',
        position: index + 1,
        published: true,
      })),
    });
    await db.enrollment.create({
      data: { id: enrollmentId, userId: learnerId, courseId, status: 'ACTIVE' },
    });
    await db.learningRecord.create({
      data: {
        userId: learnerId,
        courseId,
        lessonId: lessonA,
        status: 'COMPLETED',
        progress: 100,
        startedAt: originalDate,
        completedAt: originalDate,
        lastActivityAt: originalDate,
      },
    });
  });
  afterAll(async () => {
    await db.enrollmentStatusEvent.deleteMany({ where: { enrollmentId } });
    await db.learningRecord.deleteMany({
      where: { userId: learnerId, courseId },
    });
    await db.enrollment.deleteMany({ where: { id: enrollmentId } });
    await db.course.deleteMany({ where: { id: courseId } });
    await db.user.deleteMany({ where: { id: learnerId } });
    await db.$disconnect();
  });

  it('does not rewrite historical completion or activity on sequential and concurrent retries', async () => {
    const snapshot = await db.learningRecord.findUniqueOrThrow({
      where: key(lessonA),
    });
    await completeLesson(form(lessonA));
    await Promise.all([
      completeLesson(form(lessonA)),
      completeLesson(form(lessonA)),
    ]);
    const after = await db.learningRecord.findUniqueOrThrow({
      where: key(lessonA),
    });
    expect(after).toEqual(snapshot);
    expect(after.completedAt).toEqual(originalDate);
    expect(after.lastActivityAt).toEqual(originalDate);
    expect(
      await db.enrollmentStatusEvent.count({ where: { enrollmentId } }),
    ).toBe(0);
    expect(
      await db.enrollment.findUniqueOrThrow({ where: { id: enrollmentId } }),
    ).toMatchObject({
      status: 'ACTIVE',
      completedAt: null,
    });
  });

  it('records the final lesson and enrollment transition once without reopening completed access', async () => {
    await completeLesson(form(lessonB));
    const completed = await db.learningRecord.findUniqueOrThrow({
      where: key(lessonB),
    });
    expect(completed.status).toBe('COMPLETED');
    expect(completed.progress).toBe(100);
    expect(completed.completedAt).toBeInstanceOf(Date);
    expect(
      await db.enrollment.findUniqueOrThrow({ where: { id: enrollmentId } }),
    ).toMatchObject({
      status: 'COMPLETED',
      completedAt: completed.completedAt,
    });
    await expect(completeLesson(form(lessonB))).rejects.toThrow();
    expect(
      await db.learningRecord.findUniqueOrThrow({ where: key(lessonB) }),
    ).toEqual(completed);
    expect(
      await db.enrollmentStatusEvent.count({ where: { enrollmentId } }),
    ).toBe(1);
  });
});
