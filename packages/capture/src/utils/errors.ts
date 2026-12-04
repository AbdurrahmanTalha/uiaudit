export const errorMessage = (error: unknown): string =>
  (error instanceof Error ? error.message : String(error)).split('\n')[0];

export const fileSafeName = (value: string): string => value.replace(/[^a-z0-9._-]+/gi, '_');
