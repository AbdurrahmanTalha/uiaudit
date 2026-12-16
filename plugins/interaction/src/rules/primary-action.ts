import type { IPageSnapshot, IUINode, TProductContext } from '@uiaudit/core';
import { defineRule } from '@uiaudit/core';
import {
  BACKGROUND_TAGS,
  BUTTON_ROLE,
  COMMUNICATIONAL_CATEGORY,
  PRIMARY_ACTION_RULE_ID,
  WHITE,
} from '../constants/index';
import type { IPrimaryActionVerdict, IRgba, IScoredAction, TPrimaryActionOptions } from '../types/index';
import {
  colorDistance,
  compositeOver,
  describeNode,
  isDisabled,
  isOpaqueEnough,
  isRendered,
  meaningfulWords,
  normalizeLabel,
  parseColor,
  solidColorOr,
  unique,
} from '../utils/index';
import { primaryActionOptionsSchema } from '../validators/index';

const pageBackground = (page: IPageSnapshot): IRgba => {
  for (const tag of BACKGROUND_TAGS) {
    const node = page.nodes.find((candidate) => candidate.tag === tag);
    const color = node ? parseColor(node.styles.background) : null;

    if (isOpaqueEnough(color)) {
      return compositeOver(color, WHITE);
    }
  }

  return WHITE;
};

const isActionCandidate = (node: IUINode): boolean =>
  node.role === BUTTON_ROLE && node.interactive && !isDisabled(node) && isRendered(node);

const fillContrast = (node: IUINode, background: IRgba): number =>
  colorDistance(solidColorOr(node.styles.background, background), background);

const prominence = (node: IUINode, background: IRgba, minFillContrast: number): number => {
  const contrast = fillContrast(node, background);

  return contrast < minFillContrast ? 0 : contrast * Math.sqrt(node.box.w * node.box.h);
};

const judgePage = (page: IPageSnapshot, options: TPrimaryActionOptions): IPrimaryActionVerdict => {
  const background = pageBackground(page);
  const candidates = page.nodes.filter(isActionCandidate);

  const scored: IScoredAction[] = candidates.map((node) => ({
    node,
    score: prominence(node, background, options.minFillContrast),
  }));

  const best = Math.max(0, ...scored.map((entry) => entry.score));

  const dominant =
    best === 0 ? [] : scored.filter((entry) => entry.score >= best * options.dominanceRatio).map((entry) => entry.node);

  return { candidates, dominant, labels: unique(dominant.map((node) => normalizeLabel(node.text))) };
};

const expectedActionFor = (context: TProductContext | null, page: IPageSnapshot): string | undefined =>
  context?.pages.find((definition) => definition.id === page.pageId)?.primaryAction;

const labelMatches = (label: string, expected: string): boolean => {
  const normalizedExpected = normalizeLabel(expected);

  if (label.includes(normalizedExpected) || (label !== '' && normalizedExpected.includes(label))) {
    return true;
  }

  const expectedWords = meaningfulWords(expected);
  const labelWords = new Set(meaningfulWords(label));

  return expectedWords.length > 0 && expectedWords.every((word) => labelWords.has(word));
};

export const primaryAction = defineRule<TPrimaryActionOptions>({
  meta: {
    id: PRIMARY_ACTION_RULE_ID,
    category: COMMUNICATIONAL_CATEGORY,
    description: 'Each page should have one visually dominant main action, labelled as the context expects.',
    defaultSeverity: 'warning',
    scope: 'page',
    options: primaryActionOptionsSchema,
    fixable: 'suggestion',
    docs: {
      why: 'A single clear main action tells users what to do next; several equally loud buttons, or none, make them hesitate.',
      bad: '<button class="primary">Save</button> <button class="primary">Publish</button>',
      good: '<button class="primary">Publish</button> <button class="secondary">Save draft</button>',
    },
  },
  create(ctx) {
    const reportCompeting = (verdict: IPrimaryActionVerdict): void =>
      ctx.report({
        message: `${verdict.labels.length} buttons compete for the main action: ${verdict.dominant.map(describeNode).join(', ')}`,
        nodeIds: verdict.dominant.map((node) => node.id),
        fix: { kind: 'suggestion', text: 'Keep one filled primary button and restyle the others as secondary.' },
        data: { labels: verdict.labels },
      });

    const reportNoDominant = (verdict: IPrimaryActionVerdict, expected: string | undefined): void =>
      ctx.report({
        message: expected
          ? `No visually dominant button; expected a primary "${expected}" action`
          : `No clear main action among ${verdict.candidates.length} buttons`,
        nodeIds: verdict.candidates.map((node) => node.id),
        fix: { kind: 'suggestion', text: 'Give the main action a filled, high-contrast style so it stands out.' },
      });

    const reportMislabelled = (verdict: IPrimaryActionVerdict, expected: string): void =>
      ctx.report({
        message: `Main action is ${verdict.dominant.map(describeNode).join(', ')} but the context expects "${expected}"`,
        nodeIds: verdict.dominant.map((node) => node.id),
        fix: {
          kind: 'suggestion',
          text: `Make "${expected}" the dominant button, or update primaryAction in the context.`,
        },
        data: { expected, labels: verdict.labels },
      });

    return {
      page(page: IPageSnapshot) {
        const verdict = judgePage(page, ctx.options);
        const expected = expectedActionFor(ctx.context, page);

        if (verdict.labels.length > ctx.options.max) {
          return reportCompeting(verdict);
        }

        if (verdict.dominant.length === 0) {
          if (expected || verdict.candidates.length >= ctx.options.minButtons) {
            reportNoDominant(verdict, expected);
          }

          return;
        }

        if (expected && !verdict.labels.some((label) => labelMatches(label, expected))) {
          reportMislabelled(verdict, expected);
        }
      },
    };
  },
});
