import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { IFixPatch, IIssue } from '../src/index';
import { applyHtmlFixes, applyPatch } from '../src/index';

const HTML = `<!doctype html><html><body>
<!-- <button id="save">commented</button> -->
<div class="card primary" data-x='1'><p>Hi <b>there</b></p><div>inner</div></div>
<button id="save" style="color: red">Save</button>
<img src="a.png">
<script>const s = "<button id='save'>";</script>
<a class="link">One</a><a class="link">Two</a>
</body></html>`;

const patched = (patch: IFixPatch): string => {
  const outcome = applyPatch(HTML, patch);
  if (outcome.error) {
    throw new Error(outcome.error);
  }
  return outcome.html;
};

describe('applyPatch', () => {
  it('sets and removes attributes on a unique element', () => {
    expect(patched({ selector: '#save', op: 'set-attr', name: 'type', value: 'button' })).toContain(
      '<button id="save" style="color: red" type="button">Save</button>',
    );
    expect(patched({ selector: 'img', op: 'set-attr', name: 'alt', value: 'A "quoted" thing' })).toContain(
      '<img src="a.png" alt="A &quot;quoted&quot; thing">',
    );
    expect(patched({ selector: '#save', op: 'remove-attr', name: 'style' })).toContain(
      '<button id="save">Save</button>',
    );
  });

  it('updates inline styles', () => {
    expect(patched({ selector: 'button#save', op: 'set-style', name: 'padding', value: '8px' })).toContain(
      'style="color: red; padding: 8px"',
    );
    expect(patched({ selector: '#save', op: 'set-style', name: 'color', value: '' })).toContain(
      '<button id="save" style="">',
    );
  });

  it('replaces text and outer html with nesting awareness', () => {
    expect(patched({ selector: 'div.card', op: 'set-text', value: 'a < b' })).toContain(
      '<div class="card primary" data-x=\'1\'>a &lt; b</div>\n<button',
    );
    expect(patched({ selector: '[data-x=1]', op: 'replace-outer', value: '<section>x</section>' })).toContain(
      '<section>x</section>\n<button',
    );
  });

  it('skips patches it cannot apply safely', () => {
    expect(applyPatch(HTML, { selector: 'a.link', op: 'set-attr', name: 'x', value: 'y' }).error).toMatch(
      /matched 2 elements/,
    );
    expect(applyPatch(HTML, { selector: 'div > p', op: 'set-text', value: 'x' }).error).toMatch(
      /not a simple selector/,
    );
    expect(applyPatch(HTML, { selector: '#missing', op: 'set-text', value: 'x' }).error).toMatch(/matched nothing/);
    expect(applyPatch(HTML, { selector: 'img', op: 'set-text', value: 'x' }).error).toMatch(/void or unclosed/);
  });
});

const fixIssue = (file: string, patch: IFixPatch): IIssue => ({
  ruleId: 'test/fix',
  category: 'physical',
  severity: 'warning',
  message: '',
  why: '',
  location: {
    pageId: 'p',
    url: null,
    viewport: 'desktop',
    pages: ['p'],
    nodeIds: [],
    textIds: [],
    selectors: [],
    boxes: [],
    file,
  },
  fix: { kind: 'html', text: 'fix', patch },
  source: 'rule',
  confidence: 1,
  fingerprint: 'f',
});

describe('applyHtmlFixes', () => {
  it('applies html patches to local files, deduplicates and reports skips', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'uiaudit-fix-'));
    writeFileSync(join(dir, 'page.html'), HTML);
    const altPatch: IFixPatch = { selector: 'img', op: 'set-attr', name: 'alt', value: 'Logo' };
    const issues = [
      fixIssue('page.html', altPatch),
      fixIssue('page.html', altPatch),
      fixIssue('page.html', { selector: 'a.link', op: 'set-text', value: 'x' }),
      { ...fixIssue('page.html', altPatch), fix: { kind: 'suggestion' as const, text: 'just advice' } },
    ];
    const results = await applyHtmlFixes(issues, dir);
    expect(results).toEqual([
      {
        file: join(dir, 'page.html'),
        applied: 1,
        skipped: 1,
        skippedReasons: ["set-text a.link: selector 'a.link' matched 2 elements"],
      },
    ]);
    expect(readFileSync(join(dir, 'page.html'), 'utf8')).toContain('<img src="a.png" alt="Logo">');
  });

  it('leaves files untouched in dry-run mode', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'uiaudit-fix-'));
    writeFileSync(join(dir, 'page.html'), HTML);
    const results = await applyHtmlFixes(
      [fixIssue(join(dir, 'page.html'), { selector: 'img', op: 'set-attr', name: 'alt', value: 'x' })],
      dir,
      true,
    );
    expect(results[0]?.applied).toBe(1);
    expect(readFileSync(join(dir, 'page.html'), 'utf8')).toBe(HTML);
  });
});
