import {
  db,
  dispatchPortalRegistrationBatch,
  registrationDeliveryConfig,
  retryPortalRegistrationDeletions,
} from '@luminol/database';

const config = registrationDeliveryConfig();
if (!config) {
  console.info('Portal registration delivery is disabled or not verified');
  if (process.argv.includes('--require-enabled')) process.exitCode = 1;
} else {
  try {
    if (process.argv.includes('--retry-reviewed-deletions')) {
      const retried = await retryPortalRegistrationDeletions(db, config);
      console.info('Portal deletion retry queued by operator', retried);
    }
    const result = await dispatchPortalRegistrationBatch(db, config);
    const needsReview = await db.portalRegistrationOutbox.count({
      where: { deliveryStatus: 'NEEDS_REVIEW' },
    });
    const deletionNeedsReview = await db.portalRegistrationOutbox.count({
      where: {
        deliveryStatus: 'NEEDS_REVIEW',
        event: 'VERIFIED_STUDENT_DELETED',
      },
    });
    console.info('Portal registration batch complete', {
      ...result,
      needsReview,
      deletionNeedsReview,
    });
    if (needsReview > 0) process.exitCode = 1;
  } catch {
    console.error('Portal registration delivery failed; queue retained');
    process.exitCode = 1;
  } finally {
    await db.$disconnect();
  }
}
