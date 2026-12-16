import type { TRuleLevel } from '@uiaudit/core';
import pc from 'picocolors';
import { RULES_DESCRIPTION_WIDTH, RULES_TABLE_HEADERS } from '../constants/index';
import type { IRuleListing } from '../types/index';
import { formatTable, plural, truncate } from '../utils/index';

const flagsOf = (rule: IRuleListing): string =>
  [rule.fixable ? `fix:${rule.fixable}` : '', ...rule.requires.map((requirement) => `needs:${requirement}`)]
    .filter((flag) => flag.length > 0)
    .join(' ');

const statusColor = (colors: ReturnType<typeof pc.createColors>, status: TRuleLevel): ((text: string) => string) => {
  if (status === 'error') {
    return colors.red;
  }

  if (status === 'warning') {
    return colors.yellow;
  }

  if (status === 'info') {
    return colors.blue;
  }

  return colors.dim;
};

const rowOf = (rule: IRuleListing): string[] => [
  rule.id,
  rule.status,
  rule.defaultSeverity,
  rule.scope,
  flagsOf(rule),
  truncate(rule.description, RULES_DESCRIPTION_WIDTH),
];

export const renderRulesTable = (rules: readonly IRuleListing[], color: boolean): string => {
  const colors = pc.createColors(color);
  const lines = formatTable([[...RULES_TABLE_HEADERS], ...rules.map(rowOf)]);
  const [header = '', ...body] = lines;

  const coloredBody = body.map((line, index) => {
    const rule = rules[index];

    return rule ? line.replace(` ${rule.status} `, ` ${statusColor(colors, rule.status)(rule.status)} `) : line;
  });

  const enabled = rules.filter((rule) => rule.status !== 'off').length;

  return `${[colors.bold(header), ...coloredBody, '', `${plural(rules.length, 'rule')}, ${enabled} enabled`].join('\n')}\n`;
};
