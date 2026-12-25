import { crmIntakeConfig, db, dispatchCrmIntakeBatch } from '@luminol/database';

const config = crmIntakeConfig();
if (!config.enabled) {
  console.info('CRM intake delivery is disabled or not verified');
  if (process.argv.includes('--require-enabled')) process.exitCode = 1;
} else {
  let stopping = false;
  const stop = () => {
    stopping = true;
  };
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
  try {
    do {
      const result = await dispatchCrmIntakeBatch(db, config);
      console.info('CRM intake batch complete', {
        processed: result.processed,
      });
      if (process.argv.includes('--once') || stopping) break;
      if (!result.processed)
        await new Promise((resolve) => setTimeout(resolve, 15_000));
    } while (!stopping);
  } catch {
    // Do not log request content, credentials, or raw provider errors.
    console.error('CRM intake worker failed; queue retained for recovery');
    process.exitCode = 1;
  } finally {
    await db.$disconnect();
  }
}
