import type {
  IAuditSession,
  IFlowRun,
  IPageSnapshot,
  ITextUnit,
  IUINode,
  TPageDef,
  TProductContext,
} from '../types/index';
import { pageContentHash, stableHash } from '../utils/index';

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

const sessionHash = (
  pages: IPageSnapshot[],
  flows: IFlowRun[],
  context: TProductContext | null,
  pageDefs: TPageDef[],
): string => {
  const pageKeys = pages.map((page) => [page.pageId, page.viewport.name, pageContentHash(page)]);

  const flowKeys = flows.map((flow) => [
    flow.name,
    flow.viewport.name,
    flow.steps.map((step) => pageContentHash(step.snapshot)),
  ]);

  return stableHash(JSON.stringify({ pageKeys, flowKeys, context, pageDefs }));
};

export const createSession = (
  pages: IPageSnapshot[],
  flows: IFlowRun[],
  context: TProductContext | null,
  pageDefs: TPageDef[] = [],
): IAuditSession => {
  const snapshots = allSnapshots(pages, flows);
  const nodes = indexFirst<IUINode>(snapshots.flatMap((page) => page.nodes));
  const texts = indexFirst<ITextUnit>(snapshots.flatMap((page) => page.text));

  return {
    context,
    pageDefs,
    pages,
    flows,
    hash: sessionHash(pages, flows, context, pageDefs),
    node: (id) => nodes.get(id),
    text: (id) => texts.get(id),
    page: (pageId, viewport) =>
      pages.find((page) => page.pageId === pageId && (viewport === undefined || page.viewport.name === viewport)),
    pageIds: () => unique(pages.map((page) => page.pageId)),
    viewports: () => unique(pages.map((page) => page.viewport.name)),
  };
};
