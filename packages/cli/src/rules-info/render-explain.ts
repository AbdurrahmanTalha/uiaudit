import pc from 'picocolors';
import type { IRuleDescription, IRuleOptionInfo } from '../types/index';
import { indentLines } from '../utils/index';

const formatDefault = (option: IRuleOptionInfo): string => {
  if (option.defaultValue !== undefined) {
    return `default ${JSON.stringify(option.defaultValue)}`;
  }

  return option.required ? 'required' : 'no default';
};

const optionLine = (option: IRuleOptionInfo): string =>
  `  ${option.name}: ${option.type} (${formatDefault(option)})${option.description ? ` - ${option.description}` : ''}`;

const headerLines = (rule: IRuleDescription, bold: (text: string) => string): string[] => [
  bold(rule.id),
  rule.description,
  '',
  `plugin: ${rule.plugin} · category: ${rule.category} · scope: ${rule.scope} · default: ${rule.defaultSeverity}`,
  ...(rule.fixable ? [`fixable: ${rule.fixable}`] : []),
];

const exampleSection = (title: string, example: string | undefined): string[] =>
  example ? ['', `${title}:`, indentLines(example, '  ')] : [];

const detailsSection = (details: string | undefined): string[] =>
  details ? ['', 'How it works:', indentLines(details, '  ')] : [];

const listSection = (title: string, items: string[], empty: string): string[] => [
  '',
  `${title}: ${items.length > 0 ? items.join(', ') : empty}`,
];

export const renderExplain = (rule: IRuleDescription, color: boolean): string => {
  const colors = pc.createColors(color);

  const lines = [
    ...headerLines(rule, colors.bold),
    '',
    'Why it matters:',
    indentLines(rule.docs.why, '  '),
    ...detailsSection(rule.docs.details),
    ...exampleSection(colors.green('Good'), rule.docs.good),
    ...exampleSection(colors.red('Bad'), rule.docs.bad),
    '',
    'Options:',
    ...(rule.options.length > 0 ? rule.options.map(optionLine) : ['  none']),
    ...listSection('Uses analyzers', rule.uses, 'none'),
    ...listSection('Requires', rule.requires, 'nothing extra'),
    ...(rule.docs.url ? ['', `More: ${rule.docs.url}`] : []),
  ];

  return `${lines.join('\n')}\n`;
};
