import { github, html, json, markdown } from '@uiaudit/formatters';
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

describe('capture failures', () => {
  const notice = 'Capture navigation-failed for a: refused';

  it('replaces the clean headline in markdown', async () => {
    const result = createCleanLintResult();
    result.notices = [notice];
    const output = await markdown.format(result, PLAIN_CONTEXT);

    expect(output).toContain('❌ **Some pages could not be linted**');
    expect(output).not.toContain('No issues');
  });

  it('replaces the clean headline and body in html', async () => {
    const result = createCleanLintResult();
    result.notices = [notice];
    const output = await html.format(result, PLAIN_CONTEXT);

    expect(output).toContain('<p class="summary">Some pages could not be linted');
    expect(output).toContain('<p class="clean">Some pages could not be linted.</p>');
    expect(output).not.toContain('No issues');
  });

  it('is shown in html next to the issues', async () => {
    const result = createLintResult();
    result.notices = [notice];
    const output = await html.format(result, PLAIN_CONTEXT);

    expect(output).toContain('4 issues (2 errors, 2 warnings) · Some pages could not be linted');
    expect(output).toContain(notice);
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
