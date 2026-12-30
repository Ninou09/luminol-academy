import {
  db,
  refreshStudentCrmStatuses,
  studentCrmStatusConfig,
} from '@luminol/database';

const config = studentCrmStatusConfig();
if (!config) {
  console.info(
    'Student CRM status synchronization is disabled or not verified',
  );
  if (process.argv.includes('--require-enabled')) process.exitCode = 1;
} else {
  try {
    const result = await refreshStudentCrmStatuses(db, config);
    console.info('Student CRM status batch complete', result);
    if (result.unavailable) process.exitCode = 1;
  } catch {
    console.error('Student CRM status check failed; prior statuses retained');
    process.exitCode = 1;
  } finally {
    await db.$disconnect();
  }
}
