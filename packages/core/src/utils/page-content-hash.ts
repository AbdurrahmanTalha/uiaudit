import type { IPageSnapshot } from '../types/index';
import { stableHash } from './hash';

const originOf = (url: string): string | null =>
  url.startsWith('http') && URL.canParse(url) ? new URL(url).origin : null;

export const pageContentHash = (page: IPageSnapshot): string => {
  const content = JSON.stringify([
    page.htmlHash,
    page.nodes.map((node) => [node.path, node.text, node.attrs, node.box, node.styles, node.states]),
    page.text.map((unit) => [unit.role, unit.text, unit.destination]),
    page.ext,
  ]);
  const origin = originOf(page.url);

  return stableHash(origin ? content.replaceAll(origin, '') : content);
};
