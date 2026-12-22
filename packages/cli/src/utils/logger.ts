import type { TLogger } from '@uiaudit/core';
import { pino } from 'pino';
import { prettyFactory } from 'pino-pretty';
import type { ICliIo, ILoggerOptions } from '../types/index';

export const createLogger = (io: ICliIo, { quiet, hideNotices }: ILoggerOptions): TLogger => {
  const prettify = prettyFactory({ colorize: io.color, ignore: 'notice' });

  const write = (line: string): void => {
    if (!(hideNotices && JSON.parse(line).notice)) {
      io.stderr(prettify(line));
    }
  };

  return pino({ base: null, timestamp: false, level: quiet ? 'error' : 'info' }, { write });
};

export const logError = (io: ICliIo, message: string): void =>
  createLogger(io, { quiet: false, hideNotices: false }).error(message);
