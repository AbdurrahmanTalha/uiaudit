import { createSession, type IAuditSession, type INodeStyles, type IPageSnapshot, type IUINode } from '@uiaudit/core';
import type { IFakePageInput, TNodeOverrides } from './support.types.js';

const DEFAULT_STYLES: INodeStyles = {
  color: 'rgb(0, 0, 0)',
  background: 'rgba(0, 0, 0, 0)',
  borderColor: 'rgb(0, 0, 0)',
  borderRadius: '0px',
  borderWidth: 0,
  fontFamily: 'Inter, sans-serif',
  fontSize: 16,
  fontWeight: 400,
  lineHeight: 24,
  padding: [0, 0, 0, 0],
  margin: [0, 0, 0, 0],
  gap: 0,
  boxShadow: 'none',
  outline: 'none',
  textDecoration: 'none',
  opacity: 1,
  cursor: 'auto',
  display: 'block',
  position: 'static',
};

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
