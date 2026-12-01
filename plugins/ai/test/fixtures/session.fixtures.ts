import { createSession, productContextSchema } from '@uiaudit/core';
import type { IAuditSession, INodeStyles, IPageSnapshot, ITextUnit, IUINode, TProductContext, TTextRole } from '@uiaudit/core';

export const FIXTURE_PAGE_ID = 'home';

const STYLES: INodeStyles = {
  color: 'rgb(0, 0, 0)',
  background: 'rgba(0, 0, 0, 0)',
  borderColor: 'rgb(0, 0, 0)',
  borderRadius: '0px',
  borderWidth: 0,
  fontFamily: 'sans-serif',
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

const fixtureNode = (id: string, tag: string, text: string, interactive = false): IUINode => ({
  id,
  pageId: FIXTURE_PAGE_ID,
  parentId: null,
  selector: `#${id}`,
  path: `body>${tag}#${id}`,
  tag,
  role: interactive ? 'button' : null,
  text,
  attrs: {},
  box: { x: 0, y: 0, w: 100, h: 20 },
  styles: STYLES,
  interactive,
});

const fixtureText = (id: string, nodeId: string, role: TTextRole, text: string, locked = false): ITextUnit => ({
  id,
  nodeId,
  pageId: FIXTURE_PAGE_ID,
  role,
  text,
  locked,
});

export const fixtureContext = (overrides: Record<string, unknown> = {}): TProductContext =>
  productContextSchema.parse({
    product: { name: 'ClinicBook', purpose: 'Book clinic appointments', domain: 'healthcare booking' },
    audience: { who: 'Adult patients, many 60+', readingLevel: 8, locale: 'en-GB' },
    voice: { tone: 'calm, plain', rules: ['Sentence case for buttons'] },
    glossary: [{ term: 'Book', avoid: ['Reserve'] }, { term: 'Appointment', avoid: ['Slot'] }],
    locked: [{ pattern: 'Terms apply' }],
    pages: [{ id: FIXTURE_PAGE_ID, url: '/', purpose: 'Start a booking', primaryAction: 'Book an appointment', mustShow: ['price'] }],
    ...overrides,
  });

export const fixtureSnapshot = (screenshot = ''): IPageSnapshot => ({
  pageId: FIXTURE_PAGE_ID,
  url: 'http://localhost/',
  title: 'ClinicBook',
  viewport: { name: 'desktop', width: 1280, height: 800 },
  screenshot,
  html: '<html></html>',
  htmlHash: 'fixture',
  nodes: [
    fixtureNode('n-title', 'h1', 'Book an appointment'),
    fixtureNode('n-price', 'p', 'Your appointment costs £45 on 6 June.'),
    fixtureNode('n-button', 'button', 'Submit', true),
  ],
  text: [
    fixtureText('t-title', 'n-title', 'heading', 'Book an appointment'),
    fixtureText('t-price', 'n-price', 'body', 'Your appointment costs £45 on 6 June.'),
    fixtureText('t-button', 'n-button', 'button', 'Submit'),
  ],
  a11y: null,
  ext: {},
  suppressions: [],
});

export const fixtureSession = (context: TProductContext | null = fixtureContext(), screenshot = ''): IAuditSession =>
  createSession([fixtureSnapshot(screenshot)], [], context);

export const fixtureTextUnit = (role: TTextRole, text: string, locked = false): ITextUnit => fixtureText('t-any', 'n-any', role, text, locked);
