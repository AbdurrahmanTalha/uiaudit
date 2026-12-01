import { SEVERITY_RANK } from '../constants/index.js';
import type { TRuleLevel, TSeverity, TSeverityLevel } from '../types/index.js';

export const normalizeSeverity = (level: TSeverityLevel): TRuleLevel => (level === 'warn' ? 'warning' : level);

export const compareSeverity = (a: TSeverity, b: TSeverity): number => SEVERITY_RANK[a] - SEVERITY_RANK[b];

export const mildestSeverity = (a: TSeverity, b: TSeverity): TSeverity => (compareSeverity(a, b) >= 0 ? a : b);
