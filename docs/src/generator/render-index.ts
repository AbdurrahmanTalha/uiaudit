import { RULES_INDEX_DESCRIPTION, RULES_INDEX_TITLE } from './constants/index';
import { renderFrontmatter } from './render-frontmatter';
import type { IRuleDocPage } from './types/index';

const pluginOf = (page: IRuleDocPage): string => page.rule.plugin;

const ruleRow = (page: IRuleDocPage): string =>
  `| [\`${page.rule.id}\`](./${page.relativePath}) | ${page.rule.scope} | ${page.rule.defaultSeverity} | ${page.rule.description} |`;

const pluginSection = (plugin: string, pages: IRuleDocPage[]): string =>
  [
    `## ${plugin}`,
    '',
    '| rule | scope | default | description |',
    '| --- | --- | --- | --- |',
    ...pages.map(ruleRow),
    '',
  ].join('\n');

export const renderRulesIndex = (pages: IRuleDocPage[]): string => {
  const plugins = [...new Set(pages.map(pluginOf))];

  return [
    ...renderFrontmatter(RULES_INDEX_TITLE, RULES_INDEX_DESCRIPTION),
    `${pages.length} rules across ${plugins.length} plugins.`,
    '',
    ...plugins.map((plugin) =>
      pluginSection(
        plugin,
        pages.filter((page) => pluginOf(page) === plugin),
      ),
    ),
  ].join('\n');
};
