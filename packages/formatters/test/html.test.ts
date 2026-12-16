import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { html } from '@uiaudit/formatters';
import { afterEach, describe, expect, it } from 'vitest';
import { createCleanLintResult, createLintResult, PLAIN_CONTEXT } from './fixtures/index';

const tempDirs: string[] = [];

afterEach(() => {
  for (const dir of tempDirs.splice(0)) {
    rmSync(dir, { recursive: true, force: true });
  }
});

describe('html', () => {
  it('returns a self-contained report with an embedded screenshot and boxes', async () => {
    const output = await html.format(createLintResult(), PLAIN_CONTEXT);

    expect(output.startsWith('<!doctype html>')).toBe(true);
    expect(output.match(/data:image\/png;base64,/g)).toHaveLength(1);
    expect(output).toContain('left:10.0000%;top:60.0000%;width:25.0000%;height:20.0000%');
    expect(output.match(/class="box"/g)).toHaveLength(3);
    expect(output.match(/class="pin"/g)).toHaveLength(4);
    expect(output).toContain('<del>Click here to confirm your booking</del> → <ins>Confirm booking</ins>');
    expect(output).toContain('site (5 pages)');
    expect(output).not.toContain('<script');
    expect(output).not.toMatch(/src="(?!data:)/);
  });

  it('shows every number when issues share an element and links each to its issue', async () => {
    const output = await html.format(createLintResult(), PLAIN_CONTEXT);
    const sharedPins = output.match(/<div class="pins[^>]*>(?:<a [^>]*>\d+<\/a>){2}<\/div>/g) ?? [];

    expect(sharedPins).toHaveLength(1);
    expect(sharedPins[0]).toContain('href="#issue-1-1"');
    expect(sharedPins[0]).toContain('href="#issue-1-3"');
    expect(output).toContain('<li id="issue-1-3"');
  });

  it('escapes user content', async () => {
    const result = createLintResult();
    const first = result.issues[0];

    if (!first) {
      throw new Error('fixture has no issues');
    }

    result.issues = [{ ...first, message: '<img src=x onerror=alert(1)>' }];

    const output = await html.format(result, PLAIN_CONTEXT);

    expect(output).toContain('&lt;img src=x onerror=alert(1)&gt;');
    expect(output).not.toContain('<img src=x');
  });

  it('writes report.html when outDir is given', async () => {
    const outDir = mkdtempSync(join(tmpdir(), 'uiaudit-html-'));

    tempDirs.push(outDir);

    const message = await html.format(createLintResult(), { ...PLAIN_CONTEXT, outDir });

    expect(message).toMatch(/^HTML report written to .*report\.html$/);
    expect(readFileSync(join(outDir, 'report.html'), 'utf8')).toContain('<h1>uiaudit report</h1>');
  });

  it('renders a clean report', async () => {
    expect(await html.format(createCleanLintResult(), PLAIN_CONTEXT)).toContain('No issues found.');
  });

  it('links to the rule docs only for rules that have them', async () => {
    const result = createLintResult();

    result.rules = result.rules.map((rule) =>
      rule.id === 'content/length' ? { ...rule, docsUrl: 'https://example.com/length?a=1&b=2' } : rule,
    );

    const output = await html.format(result, PLAIN_CONTEXT);

    expect(output.match(/>Learn more</g)).toHaveLength(1);
    expect(output).toContain('href="https://example.com/length?a=1&amp;b=2"');
  });
});
