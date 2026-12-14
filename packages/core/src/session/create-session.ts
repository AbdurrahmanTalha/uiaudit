import type { IAuditSession, IFlowRun, IPageSnapshot, ITextUnit, IUINode, TProductContext } from '../types/index';
import { stableHash } from '../utils/index';

const unique = (values: string[]): string[] => [...new Set(values)];

const allSnapshots = (pages: IPageSnapshot[], flows: IFlowRun[]): IPageSnapshot[] => [
  ...pages,
  ...flows.flatMap((flow) => flow.steps.map((step) => step.snapshot)),
];

const indexFirst = <T extends { id: string }>(items: T[]): Map<string, T> => {
  const index = new Map<string, T>();

  for (const item of items) {
    if (!index.has(item.id)) {
      index.set(item.id, item);
    }
  }

  return index;
};

const sessionHash = (pages: IPageSnapshot[], flows: IFlowRun[], context: TProductContext | null): string => {
  const pageKeys = pages.map((page) => [
    page.pageId,
    page.viewport.name,
    page.htmlHash,
    page.nodes.length,
    page.text.length,
  ]);

  const flowKeys = flows.map((flow) => [
    flow.name,
    flow.viewport.name,
    flow.steps.map((step) => step.snapshot.htmlHash),
  ]);

  return stableHash(JSON.stringify({ pageKeys, flowKeys, context }));
};

export const createSession = (
  pages: IPageSnapshot[],
  flows: IFlowRun[],
  context: TProductContext | null,
): IAuditSession => {
  const snapshots = allSnapshots(pages, flows);
  const nodes = indexFirst<IUINode>(snapshots.flatMap((page) => page.nodes));
  const texts = indexFirst<ITextUnit>(snapshots.flatMap((page) => page.text));

  return {
    context,
    pages,
    flows,
    hash: sessionHash(pages, flows, context),
    node: (id) => nodes.get(id),
    text: (id) => texts.get(id),
    page: (pageId, viewport) =>
      pages.find((page) => page.pageId === pageId && (viewport === undefined || page.viewport.name === viewport)),
    pageIds: () => unique(pages.map((page) => page.pageId)),
    viewports: () => unique(pages.map((page) => page.viewport.name)),
  };
};
