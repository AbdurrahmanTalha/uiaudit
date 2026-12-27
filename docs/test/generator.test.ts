import { describe, expect, it } from 'vitest';
import { documentedPlugins, GENERATED_NOTICE, generateRuleDocs } from '../src/generator/index';

describe('rule docs generator', () => {
  const docs = generateRuleDocs(documentedPlugins());

  it('writes one page per rule at <prefix>/<name>.md', () => {
    const paths = docs.pages.map((page) => page.relativePath);

    expect(paths).toContain('spacing/off-scale.md');
    expect(paths).toContain('content/term-variants.md');
    expect(new Set(paths).size).toBe(paths.length);
  });

  it('renders why, examples and options from rule meta', () => {
    const page = docs.pages.find((candidate) => candidate.rule.id === 'spacing/off-scale');

    expect(page?.markdown).toContain('## Why it matters');
    expect(page?.markdown).toContain('```css');
    expect(page?.markdown).toContain('| `allow` | `number[]` | `[1,2]` |');
  });

  it('starts every page with quoted frontmatter', () => {
    for (const page of docs.pages) {
      const frontmatter = [
        '---',
        `# ${GENERATED_NOTICE}`,
        `title: ${JSON.stringify(page.rule.id)}`,
        `description: ${JSON.stringify(page.rule.description)}`,
        '---',
        '',
      ].join('\n');

      expect(page.markdown.startsWith(frontmatter)).toBe(true);
    }
  });

  it('links every rule from the index', () => {
    for (const page of docs.pages) {
      expect(docs.index).toContain(`](./${page.relativePath})`);
    }
  });
});
