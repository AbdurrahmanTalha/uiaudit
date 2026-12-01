import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { lintTargets } from '@uiaudit/cli';
import type { ILintTargetsResult } from '@uiaudit/cli';
import { BOOKING_CONFIG, FALSE_ALARM_RULE_IDS, SEEDED_RULE_IDS } from './constants/index.js';

const exampleDirectory = fileURLToPath(new URL('..', import.meta.url));

describe('booking example', () => {
  let configDirectory = '';
  let run: ILintTargetsResult;

  beforeAll(async () => {
    configDirectory = await mkdtemp(join(tmpdir(), 'uiaudit-booking-'));
    const configPath = join(configDirectory, 'uiaudit.config.json');
    await writeFile(configPath, JSON.stringify(BOOKING_CONFIG));
    run = await lintTargets({ cwd: exampleDirectory, configPath, format: 'stylish' });
  }, 120000);

  afterAll(async () => {
    await rm(configDirectory, { recursive: true, force: true });
  });

  const reportedRuleIds = (): Set<string> => new Set(run.result.issues.map((issue) => issue.ruleId));

  it.each(SEEDED_RULE_IDS)('finds the seeded %s defect', (ruleId) => {
    expect(reportedRuleIds()).toContain(ruleId);
  });

  it.each(FALSE_ALARM_RULE_IDS)('raises no %s false alarm', (ruleId) => {
    expect(reportedRuleIds()).not.toContain(ruleId);
  });

  it('reports the bulletin naming variants as one site issue', () => {
    const variants = run.result.issues.filter((issue) => issue.ruleId === 'content/term-variants');
    expect(variants).toHaveLength(1);
    expect(variants[0]?.message).toContain('"Operation bulletin" is called 3 different things across 3 pages');
    expect(run.output).toContain('site (3 pages)');
  });

  it('runs the booking flow through all three pages and exits with errors', () => {
    expect(run.exitCode).toBe(1);
    expect(run.result.summary.pages).toBeGreaterThanOrEqual(3);
  });
});
