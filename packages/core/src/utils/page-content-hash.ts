import type { IPageSnapshot, IUINode } from '../types/index';
import { stableHash } from './hash';
import { safeStringify } from './safe-stringify';

const originOf = (url: string): string | null =>
  url.startsWith('http') && URL.canParse(url) ? new URL(url).origin : null;

const originFreeHash = (page: IPageSnapshot, content: unknown[]): string => {
  const serialized = safeStringify([page.html || page.htmlHash, ...content]);
  const origin = originOf(page.url);

  return stableHash(origin ? serialized.replaceAll(origin, '') : serialized);
};

const sourceOf = (node: IUINode): unknown[] => [node.path, node.text, node.attrs, node.styles];

const textOf = (page: IPageSnapshot): unknown[] => page.text.map((unit) => [unit.role, unit.text, unit.destination]);

export const pageContentHash = (page: IPageSnapshot): string =>
  originFreeHash(page, [page.nodes.map((node) => [...sourceOf(node), node.box, node.states]), textOf(page), page.ext]);

export const pageChangeHash = (page: IPageSnapshot): string =>
  originFreeHash(page, [page.nodes.map(sourceOf), textOf(page)]);
