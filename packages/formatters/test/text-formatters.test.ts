import { csv, github, json, junit, markdown, toCsvLine } from '@uiaudit/formatters';
import { describe, expect, it } from 'vitest';
import { createCleanLintResult, createLintResult, PLAIN_CONTEXT } from './fixtures/index';

describe('json', () => {
  it('serializes the stable contract unchanged', async () => {
    const result = createLintResult();
    const output = await json.format(result, PLAIN_CONTEXT);
    expect(output).toBe(JSON.stringify(result, null, 2));
    expect(JSON.parse(output).schemaVersion).toBe(1);
  });
});

describe('markdown', () => {
  it('renders a PR summary with a table per severity and rewrites', async () => {
    const output = await markdown.format(createLintResult(), PLAIN_CONTEXT);
    expect(output).toContain('## uiaudit report');
    expect(output).toContain('❌ **4 issues (2 errors, 2 warnings)**');
    expect(output).toContain('### Errors (2)');
    expect(output).toContain('### Warnings (2)');
    expect(output).not.toContain('### Info');
    expect(output).toContain(
      '| `component/drift` | artifacts/booking.html (desktop) | 3 buttons differ from the dominant button style |',
    );
    expect(output).toContain('### Content rewrites (1)');
    expect(output).toContain('Click here to confirm your booking → **Confirm booking**');
  });

  it('escapes pipes and reports a clean run', async () => {
    const result = createLintResult();
    const first = result.issues[0];
    if (!first) {
      throw new Error('fixture has no issues');
    }
    result.issues = [{ ...first, message: 'a | b' }];
    expect(await markdown.format(result, PLAIN_CONTEXT)).toContain('a \\| b');
    expect(await markdown.format(createCleanLintResult(), PLAIN_CONTEXT)).toContain('✅ **No issues** across 5 pages.');
  });
});

describe('csv', () => {
  it('exports rewrites first with the content review columns', async () => {
    const lines = (await csv.format(createLintResult(), PLAIN_CONTEXT)).split('\r\n');
    expect(lines[0]).toBe('page,role,original text,suggested text,criterion,reason,rule,severity,message');
    expect(lines[1]).toBe(
      'artifacts/booking.html,button,Click here to confirm your booking,Confirm booking,concise,"Short, specific labels are faster to scan.",content/length,warning,"Button text is 6 words (max 3): ""Click here to confirm your booking"""',
    );
    expect(lines).toHaveLength(6);
    expect(lines[5]).toBe('');
    expect(lines.some((line) => line.startsWith('site,'))).toBe(true);
  });

  it('quotes special characters and neutralizes formulas', () => {
    expect(toCsvLine(['a,b', 'line\nbreak', '=SUM(A1)', 'plain', 3])).toBe('"a,b","line\nbreak",\'=SUM(A1),plain,3');
  });
});

describe('github', () => {
  it('emits workflow annotations per issue', async () => {
    const lines = (await github.format(createLintResult(), PLAIN_CONTEXT)).split('\n');
    expect(lines).toHaveLength(4);
    expect(lines[0]).toBe(
      '::warning file=artifacts/booking.html,title=spacing/off-scale::13px gap is off the 8px spacing scale [desktop]',
    );
    expect(lines[1]).toMatch(/^::error file=artifacts\/booking\.html,title=component\/drift::3 buttons differ/);
    expect(lines[3]).toMatch(
      /^::error title=content\/term-variants::"Operation bulletin" is called 3 different things/,
    );
    expect(lines[3]).toContain('[site (3 pages)]');
  });

  it('maps info to notice and escapes newlines', async () => {
    const result = createLintResult();
    const first = result.issues[0];
    if (!first) {
      throw new Error('fixture has no issues');
    }
    result.issues = [{ ...first, severity: 'info', message: 'two\nlines 100%' }];
    expect(await github.format(result, PLAIN_CONTEXT)).toMatch(/^::notice .*::two%0Alines 100%25/);
  });
});

describe('junit', () => {
  it('creates a testsuite per page and a testcase per rule', async () => {
    const output = await junit.format(createLintResult(), PLAIN_CONTEXT);
    expect(output.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
    expect(output).toContain('<testsuites name="uiaudit" tests="15" failures="2" errors="0" time="2.400">');
    expect(output).toContain('<testsuite name="artifacts/booking.html (desktop)" tests="5" failures="1"');
    expect(output).toContain('<testsuite name="https://app.example.com/dashboard (desktop)" tests="5" failures="0"');
    expect(output).toContain('<testsuite name="site (5 pages)" tests="5" failures="1"');
    expect(output).toContain('<failure message="3 buttons differ from the dominant button style" type="error">');
    expect(output).toContain('<system-out>[warning] 13px gap is off the 8px spacing scale');
    expect(output).toContain('&quot;Operation bulletin&quot;');
    expect(output.match(/<testcase /g)).toHaveLength(15);
  });
});
