import type { TProductContext } from './context.types';
import type { IUINode } from './node.types';
import type { IFlowRun, IPageSnapshot, ITextUnit } from './snapshot.types';
import type { TPageDef } from './source.types';

export interface IAuditSession {
  context: TProductContext | null;
  pageDefs: TPageDef[];
  pages: IPageSnapshot[];
  flows: IFlowRun[];
  hash: string;
  node(id: string): IUINode | undefined;
  text(id: string): ITextUnit | undefined;
  page(pageId: string, viewport?: string): IPageSnapshot | undefined;
  pageIds(): string[];
  viewports(): string[];
}
