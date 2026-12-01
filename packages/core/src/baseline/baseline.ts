import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { AUTH_EXPIRED_RULE_ID, BASELINE_SCHEMA_VERSION, RULE_ERROR_RULE_ID } from '../constants/index.js';
import type { IBaselineOutcome, IIssue, TBaselineFile } from '../types/index.js';
import { baselineFileSchema } from '../validators/index.js';
import { UiauditConfigError, describeZodError, errorMessage } from '../utils/index.js';

const NEVER_BASELINED: readonly string[] = [RULE_ERROR_RULE_ID, AUTH_EXPIRED_RULE_ID];

const parseBaseline = (raw: unknown, path: string): TBaselineFile => {
  const candidate = Array.isArray(raw) ? { schemaVersion: BASELINE_SCHEMA_VERSION, fingerprints: raw } : raw;
  const parsed = baselineFileSchema.safeParse(candidate);
  if (!parsed.success) throw new UiauditConfigError(`Invalid baseline ${path}: ${describeZodError(parsed.error)}`);
  return parsed.data;
};

export const loadBaseline = async (path: string): Promise<Set<string>> => {
  if (!existsSync(path)) return new Set();
  let raw: unknown;
  try {
    raw = JSON.parse(await readFile(path, 'utf8'));
  } catch (error) {
    throw new UiauditConfigError(`Could not read baseline ${path}: ${errorMessage(error)}`);
  }
  return new Set(parseBaseline(raw, path).fingerprints);
};

export const baselineFileFrom = (issues: readonly IIssue[]): TBaselineFile => ({
  schemaVersion: BASELINE_SCHEMA_VERSION,
  fingerprints: [...new Set(issues.filter(isBaselineable).map((issue) => issue.fingerprint))].sort(),
});

export const saveBaseline = async (path: string, issues: readonly IIssue[]): Promise<void> => {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, `${JSON.stringify(baselineFileFrom(issues), null, 2)}\n`);
};

export const isBaselineable = (issue: IIssue): boolean => !NEVER_BASELINED.includes(issue.ruleId);

export const applyBaseline = (issues: readonly IIssue[], fingerprints: ReadonlySet<string>): IBaselineOutcome => {
  const kept = issues.filter((issue) => !isBaselineable(issue) || !fingerprints.has(issue.fingerprint));
  return { kept, baselined: issues.length - kept.length };
};
