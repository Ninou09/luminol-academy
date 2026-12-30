import { createHash } from 'node:crypto';
import type { OwnerAccessDecision } from '@luminol/professional/owner-portal-commands';

type Receipt = {
  kind: 'ACCEPT' | 'REPLAY';
  contract_version: 1;
  scope: 'ACCOUNT_ADMINISTRATION_ONLY';
  command_id: string;
  payload_sha256: string;
  liveApplyEligible: false;
};

// CRM's canonical JSON sorts keys of the strict, flat access command. An
// absent optional evidence_ref is omitted, including explicit undefined
// from non-wire callers. This is a digest of fixture bytes, not a signature.
export function bindSyntheticAccessReceipt(
  kind: Receipt['kind'],
  command: OwnerAccessDecision,
): Receipt {
  const values = Object.entries(command)
    .filter(([, value]) => value !== undefined)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  const canonical =
    '{' +
    values
      .map(([key, value]) => JSON.stringify(key) + ':' + JSON.stringify(value))
      .join(',') +
    '}';
  return {
    kind,
    contract_version: 1,
    scope: 'ACCOUNT_ADMINISTRATION_ONLY',
    command_id: command.command_id,
    payload_sha256: createHash('sha256')
      .update(canonical, 'utf8')
      .digest('hex'),
    liveApplyEligible: false,
  };
}
