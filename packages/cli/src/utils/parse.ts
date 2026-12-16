import type { z } from 'zod';
import { CliUsageError } from './errors';

export const parseWith = <S extends z.ZodTypeAny>(schema: S, value: unknown, label: string): z.infer<S> => {
  const parsed = schema.safeParse(value);

  if (parsed.success) {
    return parsed.data;
  }

  const reason = parsed.error.issues.map((issue) => issue.message).join('; ');

  throw new CliUsageError(`Invalid ${label} '${String(value)}': ${reason}`);
};

export const collectValues = (value: string, previous: string[] = []): string[] => [...previous, value];
