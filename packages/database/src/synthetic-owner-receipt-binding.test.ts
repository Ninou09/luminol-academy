import { describe, expect, it } from 'vitest';
import type { OwnerAccessDecision } from '@luminol/professional/owner-portal-commands';
import { bindSyntheticAccessReceipt } from './synthetic-owner-receipt-binding';

const command: OwnerAccessDecision = {
  contract_version: 1,
  command_id: 'crm:access-decision:aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  owner_decision_ref: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  scope: 'ACCOUNT_ADMINISTRATION_ONLY',
  learner_id: 'c' + 'a'.repeat(24),
  enrollment_ref: 'c' + 'b'.repeat(24),
  course_ref: 'c' + 'c'.repeat(24),
  cohort_ref: 'c' + 'd'.repeat(24),
  decision: 'GRANT_FREE',
  version: 1,
  decided_at: '2026-12-27T00:00:00.000Z',
};

describe('synthetic receipt canonical binding', () => {
  it('uses the exact canonical hash for ACCEPT and REPLAY', () => {
    const expected = {
      contract_version: 1,
      scope: 'ACCOUNT_ADMINISTRATION_ONLY',
      command_id: command.command_id,
      payload_sha256:
        '16e41839661d70640280198582dd21f516224ed1bafbf5a51cb8b915b940f1ba',
      liveApplyEligible: false,
    };
    expect(bindSyntheticAccessReceipt('ACCEPT', command)).toEqual({
      kind: 'ACCEPT',
      ...expected,
    });
    expect(bindSyntheticAccessReceipt('REPLAY', command)).toEqual({
      kind: 'REPLAY',
      ...expected,
    });
    const reordered = Object.fromEntries(
      Object.entries(command).reverse(),
    ) as OwnerAccessDecision;
    expect(bindSyntheticAccessReceipt('ACCEPT', reordered)).toEqual({
      kind: 'ACCEPT',
      ...expected,
    });
    expect(
      bindSyntheticAccessReceipt('ACCEPT', {
        ...command,
        evidence_ref: undefined,
      }),
    ).toEqual({ kind: 'ACCEPT', ...expected });
  });

  it('includes independent paid-evidence reference and changes with payload', () => {
    const paid = {
      ...command,
      decision: 'GRANT_PAID',
      evidence_ref: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
    } as const;
    expect(bindSyntheticAccessReceipt('ACCEPT', paid).payload_sha256).toBe(
      '78aefd9090f14730917c215ebb09359b41e284ebfdf146c9028105ba38a856b0',
    );
    expect(
      bindSyntheticAccessReceipt('ACCEPT', { ...paid, version: 2 })
        .payload_sha256,
    ).not.toBe(bindSyntheticAccessReceipt('ACCEPT', paid).payload_sha256);
  });
});
