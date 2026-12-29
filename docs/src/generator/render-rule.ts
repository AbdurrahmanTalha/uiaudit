import type { IRuleDescription, IRuleOptionInfo } from '@uiaudit/cli';
import { NOTHING_EXTRA, RULES_CONTENT_PATH } from './constants/index';
import { renderFrontmatter } from './render-frontmatter';

const exampleLanguage = (code: string): string => (code.trimStart().startsWith('<') ? 'html' : 'css');

const codeBlock = (code: string): string => `\`\`\`${exampleLanguage(code)}\n${code}\n\`\`\``;

const optionDefault = (option: IRuleOptionInfo): string => {
  if (option.defaultValue !== undefined) {
    return `\`${JSON.stringify(option.defaultValue)}\``;
  }

  return option.required ? 'required' : '';
};

const escapeCell = (text: string): string => text.replace(/\|/g, '\\|');

const optionCells = (option: IRuleOptionInfo, withDescription: boolean): string[] => [
  `\`${option.name}\``,
  `\`${escapeCell(option.type)}\``,
  optionDefault(option),
  ...(withDescription ? [escapeCell(option.description ?? '')] : []),
];

const tableRow = (cells: string[]): string => `| ${cells.join(' | ')} |`;

const optionsSection = (options: IRuleOptionInfo[]): string => {
  if (options.length === 0) {
    return 'This rule has no options.';
  }

  const withDescription = options.some((option) => option.description);
  const header = ['option', 'type', 'default', ...(withDescription ? ['description'] : [])];
  const rows = options.map((option) => tableRow(optionCells(option, withDescription)));

  return [tableRow(header), tableRow(header.map(() => '---')), ...rows].join('\n');
};

const listOrNothing = (items: string[]): string =>
  items.length > 0 ? items.map((item) => `\`${item}\``).join(', ') : NOTHING_EXTRA;

const exampleSections = (rule: IRuleDescription): string[] => [
  ...(rule.docs.bad ? ['## Incorrect', '', codeBlock(rule.docs.bad), ''] : []),
  ...(rule.docs.good ? ['## Correct', '', codeBlock(rule.docs.good), ''] : []),
];

const detailsSection = (details: string | undefined): string[] => (details ? ['## How it works', '', details, ''] : []);

const linksToOwnPage = (rule: IRuleDescription): boolean =>
  rule.docs.url?.endsWith(`${RULES_CONTENT_PATH}/${rule.id}.md`) ?? false;

const configExample = (rule: IRuleDescription): string =>
  [
    '```ts',
    'export default defineConfig({',
    `  rules: { '${rule.id}': '${rule.defaultSeverity === 'error' ? 'error' : 'warn'}' },`,
    '});',
    '```',
  ].join('\n');

export const renderRuleMarkdown = (rule: IRuleDescription): string =>
  [
    ...renderFrontmatter(rule.id, rule.description),
    '| plugin | category | scope | default | fixable |',
    '| --- | --- | --- | --- | --- |',
    `| ${rule.plugin} | ${rule.category} | ${rule.scope} | ${rule.defaultSeverity} | ${rule.fixable ?? 'no'} |`,
    '',
    '## Why it matters',
    '',
    rule.docs.why,
    '',
    ...detailsSection(rule.docs.details),
    ...exampleSections(rule),
    '## Options',
    '',
    optionsSection(rule.options),
    '',
    '## Configure',
    '',
    configExample(rule),
    '',
    `Uses analyzers: ${listOrNothing(rule.uses)}. Requires: ${listOrNothing(rule.requires)}.`,
    ...(rule.docs.url && !linksToOwnPage(rule) ? ['', `More: ${rule.docs.url}`] : []),
    '',
  ].join('\n');
