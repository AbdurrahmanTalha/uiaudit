import type { IPageSnapshot, IUINode } from '@uiaudit/core';
import { defineRule, isRendered } from '@uiaudit/core';
import {
  COMMUNICATIONAL_CATEGORY,
  FULL_WIDTH_SHARE,
  LANDMARK_LABELS,
  NAV_POSITION_SHIFT_RULE_ID,
} from '../constants/index';
import type { INavComparison, INavSignature, TNavPositionShiftOptions } from '../types/index';
import { buildNodeTree, descendantsOf, normalizeLabel, pagesByViewport } from '../utils/index';
import { navPositionShiftOptionsSchema } from '../validators/index';

const findLandmark = (page: IPageSnapshot, role: string): IUINode | undefined =>
  page.nodes.find((node) => node.role === role && isRendered(node));

const linkLabels = (page: IPageSnapshot, landmark: IUINode): string[] =>
  descendantsOf(landmark, buildNodeTree(page.nodes))
    .filter((node) => node.interactive && node.text.trim() !== '')
    .map((node) => normalizeLabel(node.text));

const signatureOf = (page: IPageSnapshot, role: string): INavSignature | null => {
  const node = findLandmark(page, role);

  return node ? { page, node, box: node.box, links: linkLabels(page, node) } : null;
};

const isFullWidth = (width: number, comparison: INavComparison): boolean =>
  width >= comparison.viewportWidth * FULL_WIDTH_SHARE;

const shiftDifferences = (reference: INavSignature, other: INavSignature, comparison: INavComparison): string[] => {
  const differences: string[] = [];
  const dx = other.box.x - reference.box.x;
  const dy = other.box.y - reference.box.y;
  const dh = other.box.h - reference.box.h;
  const dw = other.box.w - reference.box.w;
  const bothFullWidth = isFullWidth(other.box.w, comparison) && isFullWidth(reference.box.w, comparison);

  if (Math.abs(dx) > comparison.tolerance) {
    differences.push(`moved ${Math.round(Math.abs(dx))}px ${dx > 0 ? 'right' : 'left'}`);
  }

  if (Math.abs(dy) > comparison.tolerance) {
    differences.push(`moved ${Math.round(Math.abs(dy))}px ${dy > 0 ? 'down' : 'up'}`);
  }

  if (Math.abs(dh) > comparison.tolerance) {
    differences.push(`height ${Math.round(reference.box.h)}px → ${Math.round(other.box.h)}px`);
  }

  if (!bothFullWidth && Math.abs(dw) > comparison.tolerance) {
    differences.push(`width ${Math.round(reference.box.w)}px → ${Math.round(other.box.w)}px`);
  }

  return differences;
};

const linkDifferences = (reference: INavSignature, other: INavSignature): string[] => {
  const missing = reference.links.filter((label) => !other.links.includes(label));
  const extra = other.links.filter((label) => !reference.links.includes(label));
  const differences: string[] = [];

  if (missing.length > 0) {
    differences.push(`missing link(s) ${missing.map((label) => `"${label}"`).join(', ')}`);
  }

  if (extra.length > 0) {
    differences.push(`extra link(s) ${extra.map((label) => `"${label}"`).join(', ')}`);
  }

  const sameSet = missing.length === 0 && extra.length === 0;

  if (sameSet && reference.links.join('|') !== other.links.join('|')) {
    differences.push('links in a different order');
  }

  return differences;
};

const differencesBetween = (reference: INavSignature, other: INavSignature, comparison: INavComparison): string[] => [
  ...shiftDifferences(reference, other, comparison),
  ...linkDifferences(reference, other),
];

const pickReference = (signatures: INavSignature[], comparison: INavComparison): INavSignature => {
  const agreement = (candidate: INavSignature): number =>
    signatures.filter((other) => differencesBetween(candidate, other, comparison).length === 0).length;

  return [...signatures].sort((first, second) => agreement(second) - agreement(first))[0] as INavSignature;
};

export const navPositionShift = defineRule<TNavPositionShiftOptions>({
  meta: {
    id: NAV_POSITION_SHIFT_RULE_ID,
    category: COMMUNICATIONAL_CATEGORY,
    description: 'The header and navigation should stay in the same place with the same links on every page.',
    defaultSeverity: 'warning',
    scope: 'site',
    options: navPositionShiftOptionsSchema,
    fixable: 'suggestion',
    docs: {
      why: 'Users build a spatial memory of the navigation; when it shifts or reorders between pages they have to search for it again.',
      bad: 'The nav is 64px tall on Home and 80px tall on Pricing, with "Docs" moved to the end.',
      good: 'One shared header component rendered identically on every page.',
    },
  },
  create(ctx) {
    const landmarkLabel = (role: string): string => LANDMARK_LABELS[role] ?? `'${role}' landmark`;

    const reportMissingLandmark = (page: IPageSnapshot, role: string, reference: INavSignature): void =>
      ctx.report({
        message: `${landmarkLabel(role)} is missing on '${page.pageId}' but present on '${reference.page.pageId}'`,
        pageIds: [page.pageId],
        key: `${role}|missing`,
      });

    const reportShift = (
      signature: INavSignature,
      reference: INavSignature,
      differences: string[],
      role: string,
    ): void =>
      ctx.report({
        message: `${landmarkLabel(role)} on '${signature.page.pageId}' differs from '${reference.page.pageId}': ${differences.join('; ')}`,
        nodeIds: [signature.node.id],
        pageIds: [signature.page.pageId],
        fix: {
          kind: 'suggestion',
          text: `Render the same ${landmarkLabel(role).toLowerCase()} component with the same links on every page.`,
        },
        data: { reference: reference.page.pageId, differences },
        key: `${role}|${differences.join('|')}`,
      });

    const comparePages = (pages: IPageSnapshot[], role: string, comparison: INavComparison): void => {
      const signatures = pages
        .map((page) => signatureOf(page, role))
        .filter((signature): signature is INavSignature => signature !== null);

      if (signatures.length < 2) {
        return;
      }

      const reference = pickReference(signatures, comparison);

      for (const signature of signatures) {
        const differences = differencesBetween(reference, signature, comparison);

        if (differences.length > 0) {
          reportShift(signature, reference, differences, role);
        }
      }

      if (signatures.length * 2 <= pages.length) {
        return;
      }

      for (const page of pages) {
        if (!signatures.some((signature) => signature.page === page)) {
          reportMissingLandmark(page, role, reference);
        }
      }
    };

    return {
      siteEnd() {
        for (const pages of pagesByViewport(ctx.session)) {
          const viewportWidth = pages[0]?.viewport.width ?? 0;

          for (const role of ctx.options.landmarks) {
            comparePages(pages, role, { tolerance: ctx.options.tolerance, viewportWidth });
          }
        }
      },
    };
  },
});
