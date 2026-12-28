import { existsSync } from 'node:fs';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  CONTENT_DIRECTORY,
  documentedPlugins,
  GENERATED_NOTICE,
  generateRuleDocs,
  RULES_DIRECTORY,
  RULES_INDEX_DESCRIPTION,
  RULES_INDEX_FILE,
  RULES_INDEX_TITLE,
} from '../src/generator/index';

const repositoryRoot = fileURLToPath(new URL('../..', import.meta.url));
const rulesDirectory = fileURLToPath(new URL(`../src/${CONTENT_DIRECTORY}/${RULES_DIRECTORY}`, import.meta.url));
const repositoryUrl = 'https://github.com/AbdurrahmanTalha/uiaudit';
const inRepositoryPrefix = `${repositoryUrl}/blob/development/`;

const frontmatter = (title: string, description: string): string =>
  [
    '---',
    `# ${GENERATED_NOTICE}`,
    `title: ${JSON.stringify(title)}`,
    `description: ${JSON.stringify(description)}`,
    '---',
    '',
  ].join('\n');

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
      expect(page.markdown.startsWith(frontmatter(page.rule.id, page.rule.description))).toBe(true);
    }

    expect(docs.index.startsWith(frontmatter(RULES_INDEX_TITLE, RULES_INDEX_DESCRIPTION))).toBe(true);
  });

  it('adds a More link only when the rule docs are somewhere else', () => {
    const markdownFor = (id: string) => docs.pages.find((page) => page.rule.id === id)?.markdown;
    const axePage = docs.pages.find((page) => page.rule.plugin === 'a11y' && page.rule.docs.url);

    expect(markdownFor('content/readability')).toBeDefined();
    expect(markdownFor('content/readability')).not.toContain('More:');
    expect(axePage?.markdown).toContain(`More: ${axePage?.rule.docs.url}`);
  });

  it('points every in-repo docs url at a real file', () => {
    const paths = docs.pages
      .map((page) => page.rule.docs.url)
      .filter((url) => url?.startsWith(repositoryUrl))
      .map((url) => url?.replace(inRepositoryPrefix, '') ?? '');

    expect(paths.length).toBeGreaterThan(0);

    for (const path of paths) {
      expect(existsSync(join(repositoryRoot, path)), path).toBe(true);
    }
  });

  it('matches the committed rule pages, so run `pnpm run docs` if this fails', async () => {
    const entries = await readdir(rulesDirectory, { recursive: true, withFileTypes: true });
    const committed = entries.filter((entry) => entry.isFile()).map((entry) => join(entry.parentPath, entry.name));
    const generated = new Map([
      ...docs.pages.map((page) => [join(rulesDirectory, page.relativePath), page.markdown] as const),
      [join(rulesDirectory, RULES_INDEX_FILE), docs.index] as const,
    ]);

    expect(committed.sort()).toEqual([...generated.keys()].sort());

    for (const [path, markdown] of generated) {
      expect(await readFile(path, 'utf8'), path).toBe(markdown);
    }
  });

  it('links every rule from the index', () => {
    for (const page of docs.pages) {
      expect(docs.index).toContain(`](./${page.relativePath})`);
    }
  });
});
