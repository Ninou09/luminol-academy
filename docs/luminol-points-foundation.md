# Luminol Points / Coins: attendance-only transition

This additive release provides an internal, points-only ledger. It does **not**
set exchange rates, grant discounts, unlock content, transfer money, add
credits, migrate production data, or enable public redemption.

## Attendance-only transition

New payment-only awards are deliberately blocked in both the application and SQL. The appended migration preserves historical ledger entries, balance projection and compensation. Existing historical entries are not reclassified or silently reversed. No attendance awards are enabled or implemented as a ledger mutation yet.

A proposed 70% threshold is available only as an explicit input to the pure assessment helper. Trusted report data must bind the exact Zoom meeting occurrence to the immutable learner identity; overlapping reconnects are merged, intervals clipped to the scheduled session, and verified payment allocation to that enrollment is required. An incomplete report, unmatched participant, pending/confirmed refund or invalid timestamps fails closed. Before launch the academy must approve the threshold, reward amount, eligibility, refund treatment and retention rules. The pure helper does not retrieve Zoom data or create an award.

The following describes the existing historical payment-ledger mechanics; it does not authorize payment-only earning.

## Source and authorization

- Standalone CRM is the operational source of truth. No CRM client, office
  payment, identity-match, invoice-line description, or unrelated enrollment
  is automatically treated as an eligible payment.
- An internal finance administrator must explicitly review and associate a
  successful recorded payment and receipt with a confirmed individual student
  enrollment. The database verifies the current admin finance permission,
  student identity, enrollment, paid invoice, successful charge, matching
  receipt and absence of refunds. The operator must independently establish
  that the payment actually belongs to that enrollment: the existing invoice
  schema does not record course allocation.
- No learner-facing write endpoint exists. Internal operations derive amounts
  from stored payment and reward evidence. A caller never supplies a credit
  amount.
- New immutable earning policy and reward records start disabled; there is no
  seed or example production rate. Only one policy may be enabled. An approved
  rule must explicitly specify DZD qualifying minor-unit block size, points per
  block, cap, effective date and refund handling. Version changes are a new
  record; historical awards keep their original policy.
- Separate runtime flag `LUMINOL_POINTS_ENABLED=1` is required. Without both
  runtime and database policy activation, the account page shows no points
  section. An unmigrated preview also shows no balance. Students only see the
  balance of their authenticated user ID, or a review status.

## Ledger behavior

An immutable entry and its balance projection commit in the same PostgreSQL
transaction. Historical earn keys are unique per payment, reservations use one stable
request id, and compensations uniquely reference their original entry. A
conditional balance update prevents overspending; duplicate insert retries do
not adjust balances. Negative net points may arise after a valid refund
reversal; spendable points are then zero. A points deficit never represents a
monetary debt.

The only implemented, **not automatically activated**, refund rule is full
point reversal on any successful partial or full refund. Unreconciled refunds
freeze spending and show a review state. A finance operator must reconcile
refunds and release unfulfilled reward reservations; there is no automatic
refund, price change, charge, material unlock, coupon or redemption completion.
Before public redemption, approve fulfillment/cancellation rules, implement
the reward fulfillment and refund reconciliation workflow and verify it.

## Verification and release

- `node --test packages/database/src/luminol-points-gate.test.mjs`
  verifies the runtime and missing-schema read guard.
- Apply the existing migrations and this additive migration to a **disposable
  local database**, then run
  `LUMINOL_POINTS_TEST_DISPOSABLE=1 TEST_DATABASE_URL=... node packages/database/operations/test-luminol-points.mjs`.
  The latest schema checks that payment-only awards and direct legacy EARN inserts are rejected. The same contract can also check original historical mechanics on an explicitly pre-cutover local schema. It creates synthetic fixtures in the isolated database and does not remove
  append-only history. The script refuses remote database URLs and refuses a
  database containing existing points configuration or entries.
- Review accounting/expiry/eligibility and refund rules with the academy owner.
  No rate, cap, qualification or reward should be silently inferred from course
  prices, prior payments or a loyalty promotion.
- Before activation: independently test multiple concurrent PostgreSQL
  connections, backup/restore, authenticated account access and explicit
  payment-to-enrollment attribution. Confirm production CRM/portal
  integration, operational ownership, privacy and verified redemption
  fulfillment. Leave all flags and records disabled until that approval.

No production data or provider credentials are needed for these local tests.
