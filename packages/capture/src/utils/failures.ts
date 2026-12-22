import type { ICaptureError, ICaptureOptions } from '@uiaudit/core';

export const logFailure = (log: ICaptureOptions['log'], subject: string, message: string): void =>
  log?.(`Failed ${subject}: ${message.split('\n')[0]}`);

export const recordFailure = (
  run: { errors: ICaptureError[]; options: Pick<ICaptureOptions, 'log'> },
  error: ICaptureError & { target: string },
): void => {
  run.errors.push(error);
  logFailure(run.options.log, error.target, error.message);
};
