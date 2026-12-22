import type { TLogger } from '@uiaudit/core';
import { pino } from 'pino';
import { prettyFactory } from 'pino-pretty';
import type { ICliIo } from '../types/index';

export const createLogger = (io: ICliIo, quiet: boolean): TLogger => {
  const prettify = prettyFactory({ colorize: io.color });

  return pino(
    { base: null, timestamp: false, level: quiet ? 'silent' : 'info' },
    { write: (line) => io.stderr(prettify(line)) },
  );
};
