import { describe, expect, it } from 'vitest';
import { documentedPlugins, generateRuleDocs } from '../generator/index.js';

describe('rule docs generator', () => {
  const docs = generateRuleDocs(documentedPlugins());

  it('writes one page per rule, including AI rules, at <prefix>/<name>.md', () => {
    const paths = docs.pages.map((page) => page.relativePath);
    expect(paths).toContain('spacing/off-scale.md');
    expect(paths).toContain('content/term-variants.md');
    expect(paths).toContain('ai/content-review.md');
    expect(new Set(paths).size).toBe(paths.length);
  });

  it('renders why, examples and options from rule meta', () => {
    const page = docs.pages.find((candidate) => candidate.rule.id === 'spacing/off-scale');
    expect(page?.markdown).toContain('## Why it matters');
    expect(page?.markdown).toContain('```css');
    expect(page?.markdown).toContain('| `allow` | `number[]` | `[1,2]` |');
  });

  it('links every rule from the index', () => {
    for (const page of docs.pages) expect(docs.index).toContain(`](${page.relativePath})`);
  });
});
