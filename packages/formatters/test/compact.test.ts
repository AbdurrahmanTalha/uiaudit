import { compact } from '@uiaudit/formatters';
import { describe, expect, it } from 'vitest';
import { createLintResult, PLAIN_CONTEXT } from './fixtures/index';

describe('compact', () => {
  it('renders two lines per issue', async () => {
    const output = await compact.format(createLintResult(), PLAIN_CONTEXT);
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
});
