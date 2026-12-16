import { defineRule, type IUINode } from '@uiaudit/core';
import { isCenteringMargin } from '../analyzers/index';
import { PHYSICAL_CATEGORY, RULE_IDS, SIDE_NAMES, TOKENS_ANALYZER_ID } from '../constants/index';
import type { ISpacingViolation, ITokenAnalysis, TSpacingOffScaleOptions, TSpacingProperty } from '../types/index';
import { formatPx, isMultipleOf, nearestValue, roundTo } from '../utils/index';
import { spacingOffScaleOptionsSchema } from '../validators/index';

const sidedValues = (property: 'padding' | 'margin', node: IUINode): [string, number][] => {
  const sides = SIDE_NAMES.map((side, index): [string, number] => [
    `${property}-${side}`,
    node.styles[property][index] ?? 0,
  ]);

  if (property === 'margin' && isCenteringMargin(node)) {
    return sides.filter(([name]) => !/left|right/.test(name));
  }

  return sides;
};

const spacingEntries = (node: IUINode, properties: readonly TSpacingProperty[]): [string, number][] =>
  properties.flatMap((property) =>
    property === 'gap' ? [['gap', node.styles.gap] as [string, number]] : sidedValues(property, node),
  );

const suggestionFor = (value: number, base: number, tokens: ITokenAnalysis): number => {
  const onScaleSystem = tokens.spacing.system.filter((candidate) => isMultipleOf(candidate, base));
  const nearestSystem = nearestValue(value, onScaleSystem);
  const rounded = Math.max(base, roundTo(value, base));

  if (nearestSystem !== null && Math.abs(nearestSystem - value) <= Math.abs(rounded - value)) {
    return nearestSystem;
  }

  return rounded;
};

const findViolations = (
  node: IUINode,
  options: TSpacingOffScaleOptions,
  base: number,
  tokens: ITokenAnalysis,
): ISpacingViolation[] =>
  spacingEntries(node, options.properties)
    .filter(([, value]) => value > 0 && !options.allow.includes(value) && !isMultipleOf(value, base))
    .map(([property, value]) => ({ property, value, suggestion: suggestionFor(value, base, tokens) }));

const shorthandOf = (property: string): string => property.split('-')[0] ?? property;

const collapseUniformSides = (violations: readonly ISpacingViolation[]): ISpacingViolation[] =>
  violations.flatMap((violation, index) => {
    const shorthand = shorthandOf(violation.property);
    const sameShorthand = violations.filter((other) => shorthandOf(other.property) === shorthand);

    const uniform =
      sameShorthand.length === SIDE_NAMES.length && sameShorthand.every((other) => other.value === violation.value);

    if (!uniform) {
      return [violation];
    }

    return violations.findIndex((other) => shorthandOf(other.property) === shorthand) === index
      ? [{ ...violation, property: shorthand }]
      : [];
  });

const describeViolations = (violations: readonly ISpacingViolation[]): string =>
  collapseUniformSides(violations)
    .map((violation) => `${violation.property} ${formatPx(violation.value)}`)
    .join(', ');

const describeFix = (violations: readonly ISpacingViolation[], tokens: ITokenAnalysis): string =>
  collapseUniformSides(violations)
    .map((violation) => `${violation.property}: use ${tokens.describe('spacing', violation.suggestion)}`)
    .join('; ');

export const spacingOffScale = defineRule<TSpacingOffScaleOptions>({
  meta: {
    id: RULE_IDS.spacingOffScale,
    category: PHYSICAL_CATEGORY,
    description: 'Padding, margins and gaps should sit on the spacing scale.',
    defaultSeverity: 'warning',
    scope: 'node',
    options: spacingOffScaleOptionsSchema,
    uses: [TOKENS_ANALYZER_ID],
    fixable: 'suggestion',
    docs: {
      why: 'A consistent spacing scale (multiples of 4 or 8px) creates visual rhythm. Odd values like 13px or 7px break that rhythm and are usually leftovers from nudging things by eye.',
      bad: '.card { padding: 13px; gap: 7px }',
      good: '.card { padding: var(--space-3); gap: var(--space-2) }',
    },
  },
  create(ctx) {
    const tokens = ctx.analysis<ITokenAnalysis>(TOKENS_ANALYZER_ID);
    const base = ctx.options.base ?? tokens.spacing.base;

    return {
      node(node) {
        const violations = findViolations(node, ctx.options, base, tokens);

        if (violations.length === 0) {
          return;
        }

        ctx.report({
          message: `${describeViolations(violations)} off the ${base}px spacing scale`,
          nodeIds: [node.id],
          fix: { kind: 'suggestion', text: describeFix(violations, tokens) },
          data: { base, values: violations.map((violation) => violation.value) },
        });
      },
    };
  },
});
