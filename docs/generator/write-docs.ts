import { mkdir, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import type { IRuleDescription } from '@uiaudit/cli';
import type { IPluginDefinition } from '@uiaudit/core';
import { collectRuleDescriptions } from './collect-rules.js';
import { RULES_DIRECTORY, RULES_INDEX_FILE } from './constants/index.js';
import { renderRulesIndex } from './render-index.js';
import { renderRuleMarkdown } from './render-rule.js';
import type { IGeneratedDocs, IRuleDocPage } from './types/index.js';

const relativePathFor = (rule: IRuleDescription): string => `${rule.id}.md`;

export const generateRuleDocs = (plugins: readonly IPluginDefinition[]): IGeneratedDocs => {
  const pages: IRuleDocPage[] = collectRuleDescriptions(plugins).map((rule) => ({
    relativePath: relativePathFor(rule),
    markdown: renderRuleMarkdown(rule),
    rule,
  }));
  return { pages, index: renderRulesIndex(pages) };
};

export const writeRuleDocs = async (docs: IGeneratedDocs, docsDirectory: string): Promise<string> => {
  const rulesDirectory = join(docsDirectory, RULES_DIRECTORY);
  await rm(rulesDirectory, { recursive: true, force: true });
  for (const page of docs.pages) {
    const path = join(rulesDirectory, page.relativePath);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, page.markdown);
  }
  await writeFile(join(rulesDirectory, RULES_INDEX_FILE), docs.index);
  return rulesDirectory;
};
