# Proposed welcome Coins policy (inactive)

Welcome Coins are a separate optional reward for a first verified student signup, not for login, payment, lesson link clicks or course completion. The suggested amount is 20, awaiting approval. Paid study/attendance Coins remain a separate rule. The pure helper checks eligibility only; it creates no balance, grants, SQL mutation, or operational policy records.

## Identity and duplicate prevention

Use the verified Clerk instance + immutable provider subject for any future one-time claim, independent of policy version. Existing signup provisioning checks the verified primary email; local profile creation or login time is not proof of first verified signup. The future handler must read trusted provider facts and verify the student role, cutoff, first signup, and history. Repeated webhooks, concurrent requests, re-login and policy changes must converge on one unique claim in the same DB transaction as an appended welcome award.

Existing identity deletion retains a minimal redacted user tombstone with provider subject to prevent revival. Do not add a separate durable tombstone, retain email hashes, or copy raw provider identity merely for Coins. A new subject after re-registration is not inherently a known person. Safe default: mark uncertain history for staff review and do not award automatically.

If the owner and privacy review later approve a narrowly scoped anti-abuse tombstone when old provider records cannot be retained, use a keyed, domain-separated HMAC of the immutable provider instance and subject, with access restricted to the claim service. A bare hash of email or phone is not sufficient and increases privacy/linkage risk. HMAC identifiers remain pseudonymous personal data, not anonymous. This would not detect a new subject belonging to the same person; do not silently broaden to email/phone fingerprinting. Define retention period, key rotation and erasure policy before any persistence; do not generate or configure a key as part of this design. Once retention expires, old cross-subject re-registration remains unresolved rather than guaranteed deduplicated.

## Ledger and gates

Before activation, owner must approve amount, effective date, eligible user roles, retention and any welcome reversal terms. Separate immutable welcome policy version, separate unique welcome claim key, and separate welcome ledger entry kind should be used in a reviewed additive migration if and when implementation is approved. Historical payment and future attendance entries remain untouched. Existing compensation semantics require specific review for welcome awards since there is no payment to refund. Use only a transactional trusted server handler; no learner-supplied award amounts or status flags, and no UI grant or API credentials created here.
