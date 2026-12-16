import { EXIT_RUN_FAILURE } from '@uiaudit/cli';
import { runAction } from './run/index';

const reportFailure = (error: unknown): number => {
  process.stdout.write(`::error::uiaudit failed: ${error instanceof Error ? error.message : String(error)}\n`);

  return EXIT_RUN_FAILURE;
};

process.exitCode = await runAction({
  env: process.env,
  cwd: process.cwd(),
  stdout: (text) => process.stdout.write(text),
})
  .then((outcome) => outcome.stepExitCode)
  .catch(reportFailure);
