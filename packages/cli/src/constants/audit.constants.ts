import type { TAuditStatus } from '../types/index.js';

export const AUDIT_STATUS_LABELS: Record<TAuditStatus, string> = { pass: 'PASS', warn: 'WARN', fail: 'FAIL' };
export const PAGE_HASHES_SCHEMA_VERSION = 1 as const;
