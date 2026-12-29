import type { IPluginDefinition, TProductContextInput } from '@uiaudit/core';
import { stringify } from 'yaml';
import { DEFAULT_CONTEXT_FILE, INIT_PLUGIN_IMPORTS, RECOMMENDED_PRESET } from '../constants/index';
import type { IInitDraft, IPageDraft } from '../types/index';

const importablePlugins = (plugins: readonly IPluginDefinition[]) =>
  plugins.flatMap((plugin) => {
    const entry = INIT_PLUGIN_IMPORTS[plugin.name];

    return entry
      ? [{ ...entry, name: plugin.name, hasRecommended: Boolean(plugin.presets?.[RECOMMENDED_PRESET]) }]
      : [];
  });

const property = ([key, value]: [string, string]): string => `${key}: ${JSON.stringify(value)}`;

const pageEntry = (page: IPageDraft): string => {
  const fields: [string, string | undefined][] = [
    ['id', page.id],
    ['url', page.url],
    ['purpose', page.title],
    ['primaryAction', page.primaryAction],
  ];

  const present = fields.filter((field): field is [string, string] => Boolean(field[1]));

  return `        { ${present.map(property).join(', ')} },`;
};

const sourcesBlock = (pages: IPageDraft[]): string =>
  pages.length > 0
    ? `  sources: [
    {
      use: 'urls',
      urls: [
${pages.map(pageEntry).join('\n')}
      ],
    },
  ],
`
    : '';

export const renderConfigSource = (draft: IInitDraft, plugins: readonly IPluginDefinition[]): string => {
  const imports = importablePlugins(plugins);

  const presets = imports
    .filter((entry) => entry.hasRecommended)
    .map((entry) => `'${entry.name}/${RECOMMENDED_PRESET}'`);

  return `import { defineConfig } from '@uiaudit/core';
${imports.map((entry) => `import ${entry.variable} from '${entry.module}';`).join('\n')}

export default defineConfig({
  context: './${DEFAULT_CONTEXT_FILE}',
${draft.baseUrl ? `  baseUrl: '${draft.baseUrl}',\n` : ''}${sourcesBlock(draft.pages)}  viewports: ['mobile', 'desktop'],
  plugins: [${imports.map((entry) => entry.variable).join(', ')}],
  extends: [${presets.join(', ')}],
  rules: {},
});
`;
};

export const renderContextYaml = (context: TProductContextInput): string => stringify(context, { lineWidth: 0 });
