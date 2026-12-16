import type { IPageSnapshot, IRuleDefinition } from '@uiaudit/core';
import { defineRule } from '@uiaudit/core';
import { ACCESSIBILITY_CATEGORY, AXE_DOCS_URL } from '../constants/index';
import type { IAxeRuleFactoryInput, IAxeRuleSpec, TAxeRuleOptions } from '../types/index';
import { axeIssue, pageViolations } from '../utils/index';
import { axeRuleOptionsSchema } from '../validators/index';

export const createAxeRule = ({ spec, matches, showAxeId }: IAxeRuleFactoryInput): IRuleDefinition<TAxeRuleOptions> =>
  defineRule<TAxeRuleOptions>({
    meta: {
      id: spec.id,
      category: ACCESSIBILITY_CATEGORY,
      description: spec.description,
      defaultSeverity: 'error',
      scope: 'page',
      options: axeRuleOptionsSchema,
      fixable: 'suggestion',
      docs: {
        why: spec.why,
        ...(spec.bad ? { bad: spec.bad } : {}),
        ...(spec.good ? { good: spec.good } : {}),
        url: AXE_DOCS_URL,
      },
    },
    create(ctx) {
      return {
        page(page: IPageSnapshot) {
          for (const violation of pageViolations(page, ctx.options.includeIncomplete).filter(matches)) {
            for (const node of violation.nodes) {
              ctx.report(axeIssue(page, violation, node, showAxeId));
            }
          }
        },
      };
    },
  });

export const createMappedAxeRule = (spec: IAxeRuleSpec): IRuleDefinition<TAxeRuleOptions> =>
  createAxeRule({ spec, matches: (violation) => spec.axeIds.includes(violation.id), showAxeId: false });
