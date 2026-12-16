import { stylish } from '@uiaudit/formatters';
import { describe, expect, it } from 'vitest';
import { createCleanLintResult, createLintResult, PLAIN_CONTEXT } from './fixtures/index';

describe('stylish', () => {
  it('renders the plan section 10 layout', async () => {
    const output = await stylish.format(createLintResult(), PLAIN_CONTEXT);
    const width = 64;

    const row = (severity: string, message: string, ruleId: string): string =>
      `  ${severity.padEnd(9)}${message.padEnd(width)}  ${ruleId}`;

    expect(output).toBe(
      [
        'artifacts/booking.html (desktop)',
        row('error', '3 buttons differ from the dominant button style', 'component/drift'),
        '           radius 6px → 8px, height 38px → 40px · .confirm-btn, .back-btn, #retry',
        row('warning', '13px gap is off the 8px spacing scale', 'spacing/off-scale'),
        '           .card-list > .card:nth-child(2)',
        row('warning', 'Button text is 6 words (max 3): "Click here to confirm your booking"', 'content/length'),
        '           suggestion: "Confirm booking"',
        '',
        'site (5 pages)',
        row('error', '"Operation bulletin" is called 3 different things', 'content/term-variants'),
        '           "Bulletin" in nav + 1 title · "OB" on dashboard (never defined)',
        '',
        '✖ 4 issues (2 errors, 2 warnings) · 1 suppressed · 0 stale suppressions · 5 pages · 2.4s',
        '',
      ].join('\n'),
    );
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
    expect(output).toContain('.a, .b, .c +2 more');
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
});
