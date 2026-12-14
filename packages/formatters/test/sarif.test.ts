import { buildSarifLog, sarif } from '@uiaudit/formatters';
import { describe, expect, it } from 'vitest';
import { createLintResult, FIXTURE_CWD, PLAIN_CONTEXT } from './fixtures/index';

describe('sarif', () => {
  it('produces a valid SARIF 2.1.0 log', async () => {
    const log = JSON.parse(await sarif.format(createLintResult(), PLAIN_CONTEXT));
    expect(log.version).toBe('2.1.0');
    expect(log.$schema).toContain('sarif-2.1.0');
    expect(log.runs).toHaveLength(1);
    expect(log.runs[0].tool.driver.name).toBe('uiaudit');
    expect(log.runs[0].tool.driver.version).toBe('0.1.0');
  });

  it('lists every configured and reported rule once', () => {
    const run = buildSarifLog(createLintResult(), FIXTURE_CWD).runs[0];
    const ids = run?.tool.driver.rules.map((rule) => rule.id);
    expect(ids).toEqual([
      'component/drift',
      'spacing/off-scale',
      'content/length',
      'content/term-variants',
      'a11y/contrast',
    ]);
    expect(run?.tool.driver.rules[0]?.fullDescription?.text).toBe('Buttons that do the same job should look the same.');
    expect(run?.tool.driver.rules[4]?.defaultConfiguration.level).toBe('error');
  });

  it('maps results with levels, locations and fingerprints', () => {
    const run = buildSarifLog(createLintResult(), FIXTURE_CWD).runs[0];
    const results = run?.results ?? [];
    expect(results).toHaveLength(4);
    for (const result of results) {
      expect(run?.tool.driver.rules[result.ruleIndex]?.id).toBe(result.ruleId);
      expect(result.locations[0]?.physicalLocation.region.startLine).toBe(1);
    }
    const drift = results.find((result) => result.ruleId === 'component/drift');
    expect(drift?.level).toBe('error');
    expect(drift?.locations[0]?.physicalLocation.artifactLocation.uri).toBe('artifacts/booking.html');
    expect(drift?.locations[0]?.logicalLocations?.map((loc) => loc.name)).toEqual([
      '.confirm-btn',
      '.back-btn',
      '#retry',
    ]);
    expect(drift?.partialFingerprints).toEqual({ 'uiaudit/v1': 'a1b2c3d4e5' });
    expect(results.find((result) => result.ruleId === 'spacing/off-scale')?.level).toBe('warning');
    const rewrite = results.find((result) => result.ruleId === 'content/length');
    expect(rewrite?.message.text).toContain('→ "Confirm booking"');
  });

  it('maps info to note and falls back to the first page uri for site issues', () => {
    const result = createLintResult();
    result.issues = result.issues.map((issue) => ({ ...issue, severity: 'info' as const }));
    const run = buildSarifLog(result, FIXTURE_CWD).runs[0];
    expect(run?.results.every((entry) => entry.level === 'note')).toBe(true);
    const site = run?.results.find((entry) => entry.ruleId === 'content/term-variants');
    expect(site?.locations[0]?.physicalLocation.artifactLocation.uri).toBe('artifacts/booking.html');
  });
});
