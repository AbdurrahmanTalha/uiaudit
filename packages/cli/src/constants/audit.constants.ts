import type { TAuditStatus } from '../types/index';

export const AUDIT_STATUS_LABELS: Record<TAuditStatus, string> = { pass: 'PASS', warn: 'WARN', fail: 'FAIL' };
export const PAGE_HASHES_SCHEMA_VERSION = 2 as const;
export const OUTDATED_PAGE_HASHES_MESSAGE =
  'The page hash format has changed. Run `uiaudit baseline save` again. That also rewrites the baseline, which accepts any new issues.';
