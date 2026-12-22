import type { TExitCode, TLogger } from '@uiaudit/core';
import { CommanderError } from 'commander';
import { EXIT_OK, EXIT_RUN_FAILURE } from '../constants/index';
import type { ICliIo, ICommandEnv } from '../types/index';
import { createLogger, describeError, isKnownFailure, processIo } from '../utils/index';
import { createProgram } from './create-program';

const exitCodeForCommanderError = (error: CommanderError): TExitCode =>
  error.exitCode === 0 ? EXIT_OK : EXIT_RUN_FAILURE;

const reportFailure = (error: unknown, logger: TLogger): TExitCode => {
  if (error instanceof CommanderError) {
    return exitCodeForCommanderError(error);
  }

  const message = isKnownFailure(error) ? error.message : `uiaudit failed: ${describeError(error)}`;

  logger.error(message);

  return EXIT_RUN_FAILURE;
};

export const runCli = async (argv: string[], io: ICliIo = processIo()): Promise<number> => {
  let exitCode: TExitCode = EXIT_OK;

  const logger = createLogger(io);

  const env: ICommandEnv = {
    io,
    logger,
    setExitCode: (code) => {
      exitCode = code;
    },
  };

  try {
    await createProgram(env).parseAsync(argv, { from: 'user' });

    return exitCode;
  } catch (error) {
    return reportFailure(error, logger);
  }
};
