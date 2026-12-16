import { describe, expect, it } from 'vitest';
import { generateCases } from '../src/bench';
import { DEFAULT_BENCH_OPTIONS } from '../src/constants/index';
import { faultCatalog, renderPage } from '../src/generator/index';

const options = { ...DEFAULT_BENCH_OPTIONS, cases: 12 };

describe('generateCases', () => {
  it('is deterministic for a seed', () => {
    expect(JSON.stringify(generateCases(options))).toBe(JSON.stringify(generateCases(options)));
  });

  it('leaves every clean case without labels and labels every injected fault', () => {
    const cases = generateCases(options);

    expect(cases[0]?.labels).toEqual([]);

    for (const benchCase of cases.slice(1, 5)) {
      expect(benchCase.labels).toHaveLength(options.faultsPerCase);
      expect(benchCase.labels.every((label) => label.ruleIds.length > 0)).toBe(true);
    }
  });

  it('applies the fault to the rendered page', () => {
    const missingAlt = faultCatalog().find((fault) => fault.id === 'missing-alt');
    const [benchCase] = generateCases({ ...options, cases: 1 });

    if (!missingAlt || !benchCase) {
      throw new Error('fixture missing');
    }

    expect(renderPage(benchCase.site, benchCase.site.pages.home)).toContain('alt=');
    missingAlt.apply(benchCase.site, 'home');
    expect(renderPage(benchCase.site, benchCase.site.pages.home)).not.toContain('alt=');
  });

  it('gives every fault a unique id', () => {
    const ids = faultCatalog().map((fault) => fault.id);

    expect(new Set(ids).size).toBe(ids.length);
  });
});
