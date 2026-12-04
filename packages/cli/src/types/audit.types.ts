import type { z } from 'zod';
import type { pageHashesFileSchema } from '../validators/audit.validators.js';

export type TAuditStatus = 'pass' | 'warn' | 'fail';
export type TPageHashesFile = z.infer<typeof pageHashesFileSchema>;

export interface IAuditSummary {
  status: TAuditStatus;
  changedPages: string[];
  totalPages: number;
  errors: number;
  warnings: number;
}
