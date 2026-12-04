import { join } from 'node:path';
import type { IIssue, IIssueLocation, ILintResult } from '@uiaudit/core';
import { FIXTURE_CWD, FIXTURE_SCREENSHOT } from './fixture.constants.js';

const bookingFile = join(FIXTURE_CWD, 'artifacts/booking.html');

const location = (overrides: Partial<IIssueLocation>): IIssueLocation => ({
  pageId: null,
  url: null,
  viewport: null,
  pages: [],
  nodeIds: [],
  textIds: [],
  selectors: [],
  boxes: [],
  ...overrides,
});

const bookingLocation = (overrides: Partial<IIssueLocation>): IIssueLocation =>
  location({
    pageId: 'booking@desktop',
    url: 'http://127.0.0.1:4173/artifacts/booking.html',
    viewport: 'desktop',
    pages: ['booking@desktop'],
    file: bookingFile,
    ...overrides,
  });

const componentDrift: IIssue = {
  ruleId: 'component/drift',
  category: 'physical',
  severity: 'error',
  message: '3 buttons differ from the dominant button style',
  why: 'Buttons that do the same job should look the same.',
  location: bookingLocation({
    nodeIds: ['n12', 'n18', 'n31'],
    selectors: ['.confirm-btn', '.back-btn', '#retry'],
    boxes: [
      { x: 20, y: 60, w: 50, h: 20 },
      { x: 90, y: 60, w: 40, h: 20 },
    ],
  }),
  fix: { kind: 'suggestion', text: 'radius 6px → 8px, height 38px → 40px' },
  source: 'rule',
  confidence: 1,
  fingerprint: 'a1b2c3d4e5',
};

const spacingOffScale: IIssue = {
  ruleId: 'spacing/off-scale',
  category: 'physical',
  severity: 'warning',
  message: '13px gap is off the 8px spacing scale',
  why: 'Spacing outside the scale makes layouts feel uneven.',
  location: bookingLocation({
    nodeIds: ['n40'],
    selectors: ['.card-list > .card:nth-child(2)'],
    boxes: [{ x: 10, y: 10, w: 180, h: 30 }],
  }),
  source: 'rule',
  confidence: 1,
  fingerprint: 'f6e5d4c3b2',
};

const contentLength: IIssue = {
  ruleId: 'content/length',
  category: 'content',
  severity: 'warning',
  message: 'Button text is 6 words (max 3): "Click here to confirm your booking"',
  why: 'Short, specific labels are faster to scan.',
  location: bookingLocation({ textIds: ['t7'], selectors: ['.confirm-btn'], boxes: [{ x: 20, y: 60, w: 50, h: 20 }] }),
  rewrite: { before: 'Click here to confirm your booking', after: 'Confirm booking' },
  source: 'rule',
  confidence: 0.9,
  fingerprint: '0123456789',
  data: { role: 'button', criterion: 'concise' },
};

const termVariants: IIssue = {
  ruleId: 'content/term-variants',
  category: 'conceptual',
  severity: 'error',
  message: '"Operation bulletin" is called 3 different things',
  why: 'One thing, one name.',
  location: location({ pages: ['booking@desktop', 'dashboard@desktop', 'settings@desktop'] }),
  fix: { kind: 'suggestion', text: '"Bulletin" in nav + 1 title · "OB" on dashboard (never defined)' },
  source: 'rule',
  confidence: 0.95,
  fingerprint: 'deadbeef00',
};

export const createLintResult = (): ILintResult => ({
  schemaVersion: 1,
  tool: { name: 'uiaudit', version: '0.1.0' },
  issues: [spacingOffScale, componentDrift, contentLength, termVariants],
  pages: [
    {
      pageId: 'booking@desktop',
      url: 'http://127.0.0.1:4173/artifacts/booking.html',
      viewport: 'desktop',
      title: 'Book a slot',
      screenshot: FIXTURE_SCREENSHOT,
      file: bookingFile,
    },
    {
      pageId: 'dashboard@desktop',
      url: 'https://app.example.com/dashboard',
      viewport: 'desktop',
      title: 'Dashboard',
      screenshot: 'missing-dashboard.png',
    },
  ],
  summary: {
    errors: 2,
    warnings: 2,
    infos: 0,
    suppressed: 1,
    baselined: 0,
    staleSuppressions: 0,
    pages: 5,
    flows: 0,
    durationMs: 2400,
  },
  notices: [],
  rules: [
    { id: 'component/drift', severity: 'error', source: 'visual' },
    { id: 'spacing/off-scale', severity: 'warning', source: 'visual' },
    { id: 'content/length', severity: 'warning', source: 'content' },
    { id: 'content/term-variants', severity: 'error', source: 'content' },
    { id: 'a11y/contrast', severity: 'error', source: 'a11y' },
  ],
});

export const createCleanLintResult = (): ILintResult => ({
  ...createLintResult(),
  issues: [],
  summary: { ...createLintResult().summary, errors: 0, warnings: 0, suppressed: 0 },
});
