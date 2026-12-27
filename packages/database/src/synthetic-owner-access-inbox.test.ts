import { describe, expect, it, vi } from 'vitest';
import type { Pool } from 'pg';
import type { OwnerAccessFacts } from '@luminol/professional/owner-portal-commands';
import { recordSyntheticOwnerAccessReceipt } from './synthetic-owner-access-inbox';

const facts = {
  scope: 'SYNTHETIC_ONLY',
  ownerVerified: true,
} as Omit<OwnerAccessFacts, 'history'>;
const cuid = (c: string) => 'c' + c.repeat(24);
const command = {
  contract_version: 1,
  command_id: 'crm:access-decision:aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  owner_decision_ref: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  scope: 'ACCOUNT_ADMINISTRATION_ONLY',
  learner_id: cuid('a'),
  enrollment_ref: cuid('b'),
  course_ref: cuid('c'),
  cohort_ref: cuid('d'),
  decision: 'GRANT_FREE',
  version: 1,
  decided_at: '2026-12-27T00:00:00.000Z',
};
describe('synthetic access inbox runtime gate', () => {
  it('rejects invalid input and unverified owners before connecting', async () => {
    const connect = vi.fn();
    const pool = { connect } as unknown as Pool;
    expect(
      await recordSyntheticOwnerAccessReceipt(
        pool,
        { ...command, participant_url: 'private' },
        facts,
      ),
    ).toMatchObject({ kind: 'REJECT', code: 'INVALID_COMMAND' });
    expect(
      await recordSyntheticOwnerAccessReceipt(pool, command, {
        ...facts,
        ownerVerified: false,
      }),
    ).toMatchObject({ kind: 'REJECT', code: 'UNVERIFIED_OWNER' });
    expect(connect).not.toHaveBeenCalled();
  });
  it('cannot use default, remote or non-dedicated databases', async () => {
    for (const connectionString of [
      undefined,
      'postgresql://test@localhost/luminol',
      'postgresql://test@remote.example/luminol_owner_inbox_test',
      'postgresql://test@localhost/luminol_owner_inbox_test?host=remote.example',
    ]) {
      const connect = vi.fn();
      const pool = {
        options: { connectionString },
        connect,
      } as unknown as Pool;
      expect(
        await recordSyntheticOwnerAccessReceipt(pool, command, facts),
      ).toMatchObject({ kind: 'REJECT', code: 'NOT_SYNTHETIC' });
      expect(connect).not.toHaveBeenCalled();
    }
  });
  it('refuses non-test runtime and keeps storage failure generic', async () => {
    const connect = vi.fn().mockRejectedValue(new Error('private details'));
    const pool = {
      options: {
        connectionString:
          'postgresql://test@127.0.0.1/luminol_owner_inbox_test',
      },
      connect,
    } as unknown as Pool;
    vi.stubEnv('NODE_ENV', 'production');
    try {
      expect(
        await recordSyntheticOwnerAccessReceipt(pool, command, facts),
      ).toMatchObject({ kind: 'REJECT', code: 'NOT_SYNTHETIC' });
      expect(connect).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllEnvs();
    }
    expect(
      await recordSyntheticOwnerAccessReceipt(pool, command, facts),
    ).toEqual({
      kind: 'REJECT',
      code: 'STORAGE_UNAVAILABLE',
      liveApplyEligible: false,
    });
  });
});
