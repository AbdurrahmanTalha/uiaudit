import type { IAxeViolation, IPageLike, IPageSnapshot } from '@uiaudit/core';
import { defineExtractor } from '@uiaudit/core';
import { AXE_TARGETS_EXTRACTOR_ID } from '../constants/index';
import type { IAxeTargetLookup, TAxeTargetMap } from '../types/index';
import { axeTargetKey } from '../utils/index';
import { mapAxeTargetsInPage } from './map-axe-targets-in-page';

const reportedViolations = (snapshot: Omit<IPageSnapshot, 'ext'>): IAxeViolation[] =>
  snapshot.a11y ? [...snapshot.a11y.violations, ...snapshot.a11y.incomplete] : [];

const lookupFor = (snapshot: Omit<IPageSnapshot, 'ext'>): IAxeTargetLookup => ({
  targets: [
    ...new Set(
      reportedViolations(snapshot).flatMap((violation) => violation.nodes.map((node) => axeTargetKey(node.target))),
    ),
  ],
  nodes: snapshot.nodes.map((node) => ({ id: node.id, selector: node.selector })),
});

export const axeTargetsExtractor = defineExtractor<TAxeTargetMap>({
  id: AXE_TARGETS_EXTRACTOR_ID,
  version: 1,
  async onPage(page: IPageLike, snapshot) {
    const lookup = lookupFor(snapshot);

    if (lookup.targets.length === 0) {
      return {};
    }

    return page.evaluate(mapAxeTargetsInPage, lookup);
  },
});
