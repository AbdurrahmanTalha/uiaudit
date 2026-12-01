import type { TProductContext } from './context.types.js';
import type { IUINode } from './node.types.js';
import type { IFlowRun, IPageSnapshot, ITextUnit } from './snapshot.types.js';

export interface IAuditSession {
  context: TProductContext | null;
  pages: IPageSnapshot[];
  flows: IFlowRun[];
  hash: string;
  node(id: string): IUINode | undefined;
  text(id: string): ITextUnit | undefined;
  page(pageId: string, viewport?: string): IPageSnapshot | undefined;
  pageIds(): string[];
  viewports(): string[];
}
