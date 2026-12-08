import { resolve } from 'node:path';
import { fileLearningRepository } from '../lib/iprimary/files';

try {
  const catalogue = await fileLearningRepository(
    resolve('content/iprimary'),
    resolve('public'),
  ).load();
  const subjects = catalogue.years.flatMap(({ id }) =>
    catalogue.subjectsForYear(id),
  );
  const units = subjects.flatMap(({ units }) => units);
  const lessons = units.flatMap(({ lessons }) => lessons);
  console.log(
    `Validated iPrimary content: ${catalogue.years.length} years, ${subjects.length} subject entries, ${units.length} units, ${lessons.length} lessons.`,
  );
} catch (error) {
  console.error(
    error instanceof Error
      ? error.message
      : 'Unable to validate iPrimary content.',
  );
  process.exitCode = 1;
}
