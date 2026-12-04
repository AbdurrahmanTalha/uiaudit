import { createSession, type IAuditSession, type IPageSnapshot, type IUINode } from '@uiaudit/core';
import { DEFAULT_STYLES } from './fixture.constants.js';
import type { IFakePageInput, TNodeOverrides } from './support.types.js';

export const fakeNode = (id: string, overrides: TNodeOverrides = {}): IUINode => ({
  id,
  pageId: 'index',
  parentId: null,
  selector: `#${id}`,
  path: `body/${id}`,
  tag: 'div',
  role: null,
  text: '',
  attrs: {},
  box: { x: 0, y: 0, w: 100, h: 40 },
  interactive: false,
  ...overrides,
  styles: { ...DEFAULT_STYLES, ...overrides.styles },
});

export const fakePage = ({ pageId, nodes, viewport = 'desktop', ext = {} }: IFakePageInput): IPageSnapshot => ({
  pageId,
  url: `http://localhost/${pageId}.html`,
  title: pageId,
  viewport: { name: viewport, width: 1280, height: 800 },
  screenshot: '',
  html: '',
  htmlHash: pageId,
  nodes: nodes.map((node) => ({ ...node, pageId })),
  text: [],
  a11y: null,
  ext,
  suppressions: [],
});

export const fakeSession = (pages: IPageSnapshot[]): IAuditSession => createSession(pages, [], null);
