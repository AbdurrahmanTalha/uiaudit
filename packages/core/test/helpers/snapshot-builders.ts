import type { INodeStyles, IPageSnapshot, ISuppressionDirective, ITextUnit, IUINode, IViewport } from '../../src/index';

export const DESKTOP: IViewport = { name: 'desktop', width: 1440, height: 900 };

export const makeStyles = (overrides: Partial<INodeStyles> = {}): INodeStyles => ({
  color: '#111111',
  background: '#ffffff',
  borderColor: '#000000',
  borderRadius: '0px',
  borderWidth: 0,
  fontFamily: 'Inter',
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
  ...overrides,
});

export const makeNode = (pageId: string, id: string, overrides: Partial<IUINode> = {}): IUINode => ({
  id,
  pageId,
  parentId: null,
  selector: `#${id}`,
  path: `body>${id}`,
  tag: 'div',
  role: null,
  text: '',
  attrs: { id },
  box: { x: 0, y: 0, w: 100, h: 20 },
  styles: makeStyles(),
  interactive: false,
  ...overrides,
});

export const makeText = (
  pageId: string,
  id: string,
  nodeId: string,
  overrides: Partial<ITextUnit> = {},
): ITextUnit => ({
  id,
  nodeId,
  pageId,
  role: 'body',
  text: '',
  locked: false,
  ...overrides,
});

export const makeDirective = (
  id: string,
  nodeId: string,
  rules: string[],
  kind: ISuppressionDirective['kind'] = 'subtree',
): ISuppressionDirective => ({
  id,
  rules,
  kind,
  nodeId,
  selector: `#${nodeId}`,
});

export const makePage = (pageId: string, overrides: Partial<IPageSnapshot> = {}): IPageSnapshot => ({
  pageId,
  url: `http://localhost/${pageId}`,
  title: pageId,
  viewport: DESKTOP,
  screenshot: '',
  html: '',
  htmlHash: `hash-${pageId}`,
  nodes: [],
  text: [],
  a11y: null,
  ext: {},
  suppressions: [],
  ...overrides,
});
