export class UiauditConfigError extends Error {
  readonly code = 'config-error';

  constructor(message: string) {
    super(message);
    this.name = 'UiauditConfigError';
  }
}

export const isConfigError = (error: unknown): error is UiauditConfigError => error instanceof UiauditConfigError;

export const errorMessage = (error: unknown): string => (error instanceof Error ? error.message : String(error));
