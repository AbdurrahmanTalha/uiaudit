import { stylish } from '@uiaudit/formatters';
import { describe, expect, it } from 'vitest';
import { createCleanLintResult, createLintResult, PLAIN_CONTEXT } from './fixtures/index';

describe('stylish', () => {
  it('numbers each issue and labels its element, fix, location and rule', async () => {
    const output = await stylish.format(createLintResult(), PLAIN_CONTEXT);

    expect(output).toBe(
      [
        'artifacts/booking.html (desktop)',
        '',
        '  1  error    3 buttons differ from the dominant button style',
        '     fix      radius 6px → 8px, height 38px → 40px',
        '     where    .confirm-btn',
        '              .back-btn',
        '              #retry',
        '     rule     component/drift',
        '',
        '  2  warning  13px gap is off the 8px spacing scale',
        '     element  <div.card.wide> "Flu vaccines are available"',
        '     where    .card-list > .card:nth-child(2)',
        '     rule     spacing/off-scale',
        '',
        '  3  warning  Button text is 6 words (max 3): "Click here to confirm your booking"',
        '     rewrite  "Confirm booking"',
        '     where    .confirm-btn',
        '     rule     content/length',
        '',
        'site (5 pages)',
        '',
        '  1  error    "Operation bulletin" is called 3 different things',
        '     pages    booking@desktop, dashboard@desktop, settings@desktop',
        '     fix      "Bulletin" in nav + 1 title · "OB" on dashboard (never defined)',
        '     rule     content/term-variants',
        '',
        'To see these on a screenshot, add: -f html -o report.html',
        '',
        '✖ 4 issues (2 errors, 2 warnings) · 1 suppressed · 0 stale suppressions · 5 pages · 2.4s',
        '',
      ].join('\n'),
    );
  });

  it('strips control characters from page text', async () => {
    const result = createLintResult();

    result.issues = result.issues.map((issue) => ({
      ...issue,
      location: { ...issue.location, elements: [{ tag: 'p', id: 'note', classes: [], text: 'red\u001b[31m' }] },
    }));

    const output = await stylish.format(result, PLAIN_CONTEXT);

    expect(output).toContain('<p#note> "red[31m"');
    expect(output).not.toContain('\u001b');
  });

  it('prints a clean summary when there are no issues', async () => {
    const output = await stylish.format(createCleanLintResult(), PLAIN_CONTEXT);

    expect(output.startsWith('✔ No issues')).toBe(true);
    expect(output).toContain('0 suppressed · 0 stale suppressions · 5 pages · 2.4s');
  });

  it('emits ANSI colors only when ctx.color is true', async () => {
    const colored = await stylish.format(createLintResult(), { ...PLAIN_CONTEXT, color: true });
    const plain = await stylish.format(createLintResult(), PLAIN_CONTEXT);

    expect(colored).toContain('\u001b[');
    expect(plain).not.toContain('\u001b[');
  });

  it('does not call a run with failed captures clean', async () => {
    const result = createLintResult();

    result.issues = [];
    result.notices = ['Capture navigation-failed for a: refused'];

    const output = await stylish.format(result, PLAIN_CONTEXT);

    expect(output).toContain('Some pages could not be linted');
    expect(output).not.toContain('No issues');
  });

  it('shows notices, info counts and truncates long selector lists', async () => {
    const result = createLintResult();

    result.notices = ['Skipped 1 rule(s) that need flows'];

    const first = result.issues[0];

    if (!first) {
      throw new Error('fixture has no issues');
    }

    result.issues = [
      { ...first, severity: 'info', location: { ...first.location, selectors: ['.a', '.b', '.c', '.d', '.e'] } },
    ];

    const output = await stylish.format(result, PLAIN_CONTEXT);

    expect(output).toContain('ℹ Skipped 1 rule(s) that need flows');
    expect(output).toMatch(/where +\.a\n +\.b\n +\.c\n +\+2 more\n/);
    expect(output).toContain('✖ 1 issue (0 errors, 0 warnings, 1 info)');
  });

  it('lists issues that span several pages under site even when they name a first page', async () => {
    const result = createLintResult();

    result.issues = result.issues.map((issue) =>
      issue.ruleId === 'content/term-variants'
        ? { ...issue, location: { ...issue.location, pageId: 'booking@desktop' } }
        : issue,
    );

    const output = await stylish.format(result, PLAIN_CONTEXT);
    const siteSection = output.slice(output.indexOf('site (5 pages)'));
    const pageSection = output.slice(0, output.indexOf('site (5 pages)'));

    expect(siteSection).toContain('content/term-variants');
    expect(pageSection).not.toContain('content/term-variants');
  });

  it('links to the rule docs only for rules that have them', async () => {
    const result = createLintResult();

    result.rules = result.rules.map((rule) =>
      rule.id === 'content/length' ? { ...rule, docsUrl: 'https://example.com/length?a=1&b=2' } : rule,
    );

    const output = await stylish.format(result, PLAIN_CONTEXT);

    expect(output.match(/learn +https:\/\/example\.com\/length/g)).toHaveLength(1);
  });
});
