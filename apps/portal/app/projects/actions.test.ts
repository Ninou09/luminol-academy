import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createProfessionalSubmissionDraft,
  saveProfessionalSubmissionDraft,
  submitProfessionalSubmission,
} from './actions';
const mock = vi.hoisted(() => ({
  query: vi.fn(),
  execute: vi.fn(),
  revalidate: vi.fn(),
}));
vi.mock('@luminol/auth', () => ({
  requireUser: async () => ({ id: 'student-id' }),
  AuthorizationError: class extends Error {},
}));
vi.mock('@luminol/database', () => ({
  db: {
    $transaction: async (fn: (tx: unknown) => unknown) =>
      fn({ $queryRaw: mock.query, $executeRaw: mock.execute }),
  },
}));
vi.mock('next/cache', () => ({ revalidatePath: mock.revalidate }));
vi.mock('../../lib/professional-notifications.server', () => ({
  createProfessionalTransitionNotification: vi.fn(),
}));
const form = () => {
  const f = new FormData();
  f.set('projectId', 'project-id');
  f.set('submissionId', 'submission-id');
  f.set('artifactUrl', 'https://example.test/work');
  f.set('reflection', 'A valid synthetic reflection for the project.');
  return f;
};
beforeEach(() => {
  vi.clearAllMocks();
  mock.query.mockResolvedValue([]);
});
describe('project action access guard', () => {
  it.each([
    createProfessionalSubmissionDraft,
    saveProfessionalSubmissionDraft,
    submitProfessionalSubmission,
  ])(
    'requires current eligible enrollment before writing (%s)',
    async (action) => {
      await expect(action(form())).rejects.toThrow();
      expect(mock.execute).not.toHaveBeenCalled();
      expect(mock.query).toHaveBeenCalledTimes(1);
      const sql = (mock.query.mock.calls[0]?.[0] as TemplateStringsArray).join(
        '?',
      );
      expect(sql).toContain('"expiresAt" > CURRENT_TIMESTAMP');
      expect(sql).toContain('course."published" = true');
      expect(sql).toContain('project."active" = true');
      expect(sql).toContain('enrollment."status" = \'ACTIVE\'');
      expect(sql).toContain('FOR UPDATE');
      expect(mock.query.mock.calls[0]).toContain('student-id');
    },
  );
  it('continues saving an authorized draft', async () => {
    mock.query.mockResolvedValueOnce([
      { id: 'submission-id', status: 'DRAFT', reviewerUserId: null },
    ]);
    await saveProfessionalSubmissionDraft(form());
    expect(mock.execute).toHaveBeenCalledTimes(2);
  });
});

describe('project link validation', () => {
  it.each([
    'http://example.test/work',
    'https://user:pass@example.test/work',
    'https://user@example.test/work',
    'https://example.test/a b',
    'javascript:alert(1)',
  ])('rejects unsafe links before accessing the database (%s)', async (url) => {
    const input = form();
    input.set('artifactUrl', url);
    await expect(saveProfessionalSubmissionDraft(input)).rejects.toThrow();
    await expect(submitProfessionalSubmission(input)).rejects.toThrow();
    expect(mock.query).not.toHaveBeenCalled();
    expect(mock.execute).not.toHaveBeenCalled();
  });

  it('still permits an empty draft but not an empty submission', async () => {
    const input = form();
    input.set('artifactUrl', '');
    mock.query.mockResolvedValueOnce([
      { id: 'submission-id', status: 'DRAFT', reviewerUserId: null },
    ]);
    await saveProfessionalSubmissionDraft(input);
    expect(mock.execute).toHaveBeenCalledTimes(2);
    vi.clearAllMocks();
    await expect(submitProfessionalSubmission(input)).rejects.toThrow();
    expect(mock.query).not.toHaveBeenCalled();
  });
});
