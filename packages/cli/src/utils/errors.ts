import { BrowserNotInstalledError } from '@uiaudit/capture';
import { isConfigError } from '@uiaudit/core';

export class CliUsageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CliUsageError';
  }
}

export const isUsageError = (error: unknown): error is CliUsageError => error instanceof CliUsageError;

export const isKnownFailure = (error: unknown): error is Error =>
  isUsageError(error) || isConfigError(error) || error instanceof BrowserNotInstalledError;

export const describeError = (error: unknown): string => (error instanceof Error ? error.message : String(error));
