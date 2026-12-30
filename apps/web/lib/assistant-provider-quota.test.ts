import { afterEach, expect, it, vi } from 'vitest';

const { transaction } = vi.hoisted(() => ({ transaction: vi.fn() }));
vi.mock('@luminol/database', () => ({ db: { $transaction: transaction } }));

import { reserveAssistantProviderCall } from './assistant-provider-quota.server';

afterEach(() => {
  transaction.mockReset();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

it('fails closed without a database or with an invalid limit even in development', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  vi.stubEnv('DATABASE_URL', '');
  await expect(reserveAssistantProviderCall(5, 'test-id')).resolves.toEqual({
    allowed: false,
    reason: 'unavailable',
  });
  vi.stubEnv('DATABASE_URL', 'postgresql://fixture.invalid/test');
  await expect(reserveAssistantProviderCall(0, 'test-id')).resolves.toEqual({
    allowed: false,
    reason: 'unavailable',
  });
  expect(transaction).not.toHaveBeenCalled();
});

it('logs only a safe failure category and denies on a database error', async () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  vi.stubEnv('DATABASE_URL', 'postgresql://fixture.invalid/test');
  transaction.mockRejectedValue({
    code: 'P1001',
    message: 'do-not-log-test-detail',
  });
  await expect(reserveAssistantProviderCall(5, 'test-id')).resolves.toEqual({
    allowed: false,
    reason: 'unavailable',
  });
  expect(log).toHaveBeenCalledOnce();
  expect(log.mock.calls[0]?.[0]).toContain('database_connection');
  expect(log.mock.calls[0]?.[0]).not.toContain('do-not-log-test-detail');
});
