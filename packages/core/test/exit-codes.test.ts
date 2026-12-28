import { describe, expect, it } from 'vitest';
import type { ICapturer, IIssue, IUiauditConfig } from '../src/index';
import { computeExitCode, lint, sortIssues } from '../src/index';
import { makeNode, makePage, makePlugin, makeRule, reportEveryNodeRule } from './helpers/index';

const issue = (severity: IIssue['severity'], pageId: string, y: number, ruleId = 'test/x'): IIssue => ({
  ruleId,
  category: 'physical',
  severity,
  message: '',
  why: '',
  location: {
    pageId,
    url: null,
    viewport: 'desktop',
    pages: [pageId],
    nodeIds: [],
    textIds: [],
    selectors: [],
    boxes: [{ x: 0, y, w: 1, h: 1 }],
  },
  fingerprint: `${severity}${pageId}${y}`,
});

describe('exit codes', () => {
  it('is 0 for clean or info-only runs, 1 for errors or too many warnings', () => {
    expect(computeExitCode([])).toBe(0);
    expect(computeExitCode([issue('info', 'a', 0)])).toBe(0);
    expect(computeExitCode([issue('warning', 'a', 0)])).toBe(0);
    expect(computeExitCode([issue('warning', 'a', 0), issue('warning', 'a', 1)], 1)).toBe(1);
    expect(computeExitCode([issue('warning', 'a', 0)], 1)).toBe(0);
    expect(computeExitCode([issue('error', 'a', 0)])).toBe(1);
    expect(computeExitCode([issue('error', 'a', 0, 'core/auth-expired')])).toBe(2);
  });

  it('is 2 when a page could not be captured', async () => {
    const capturer: ICapturer = {
      capture: async () => ({
        pages: [],
        flows: [],
        errors: [{ code: 'navigation-failed', message: 'refused', target: 'a' }],
      }),
      close: async () => undefined,
    };

    const run = await lint({ config: {}, cwd: process.cwd(), targets: [{ id: 'a', url: 'http://x' }], capturer });

    expect(run.exitCode).toBe(2);
  });

  it('applies maxWarnings from config in lint', async () => {
    const config: IUiauditConfig = {
      plugins: [makePlugin({ name: 'test', rules: [reportEveryNodeRule('test/a')] })],
      rules: { 'test/a': 'warn' },
      maxWarnings: 1,
    };

    const pages = [makePage('home', { nodes: [makeNode('home', 'a'), makeNode('home', 'b')] })];

    expect((await lint({ cwd: process.cwd(), config, snapshots: { pages } })).exitCode).toBe(1);

    expect(
      (await lint({ cwd: process.cwd(), config: { ...config, maxWarnings: 2 }, snapshots: { pages } })).exitCode,
    ).toBe(0);
  });

  it('stops with core/auth-expired and exit 2 when capture reports it', async () => {
    const capturer: ICapturer = {
      capture: async () => ({
        pages: [],
        flows: [],
        errors: [
          {
            code: 'auth-expired',
            message: "No session for 'admin'. Run `uiaudit auth login admin`.",
            target: 'dashboard',
          },
        ],
      }),
      close: async () => undefined,
    };

    const run = await lint({
      cwd: process.cwd(),
      config: {},
      capturer,
      targets: [{ id: 'dashboard', url: 'http://x/dashboard' }],
    });

    expect(run.exitCode).toBe(2);
    expect(run.result.issues).toHaveLength(1);
    expect(run.result.issues[0]).toMatchObject({ ruleId: 'core/auth-expired', severity: 'error' });
    expect(run.result.notices).toEqual([expect.stringContaining('Capture auth-expired for dashboard')]);
  });

  it('keeps the auth failure and other capture errors in the notices when the rule is off', async () => {
    const capturer: ICapturer = {
      capture: async () => ({
        pages: [],
        flows: [],
        errors: [
          { code: 'auth-expired', message: 'No session.', target: 'dashboard' },
          { code: 'navigation-failed', message: 'refused', target: 'a' },
        ],
      }),
      close: async () => undefined,
    };

    const run = await lint({
      cwd: process.cwd(),
      config: { rules: { 'core/auth-expired': 'off' } },
      capturer,
      targets: [{ id: 'dashboard', url: 'http://x/dashboard' }],
    });

    expect(run.exitCode).toBe(2);
    expect(run.result.issues).toEqual([]);
    expect(run.result.notices).toEqual([
      'Capture auth-expired for dashboard: No session.',
      'Capture navigation-failed for a: refused',
    ]);
  });
});

describe('sorting', () => {
  it('sorts by severity, page order then position, stably', () => {
    const sorted = sortIssues(
      [
        issue('warning', 'b', 5),
        issue('error', 'b', 9),
        issue('warning', 'a', 7),
        issue('warning', 'a', 2),
        issue('info', 'a', 0),
      ],
      ['b', 'a'],
    );

    expect(sorted.map((entry) => entry.fingerprint)).toEqual([
      'errorb9',
      'warningb5',
      'warninga2',
      'warninga7',
      'infoa0',
    ]);
  });

  it('returns issues sorted from lint', async () => {
    const rule = makeRule('test/s', (ctx) => ({
      node: (node) =>
        ctx.report({ message: node.id, nodeIds: [node.id], severity: node.id === 'low' ? 'info' : undefined }),
    }));

    const config: IUiauditConfig = {
      plugins: [makePlugin({ name: 'test', rules: [rule] })],
      rules: { 'test/s': 'error' },
    };

    const pages = [
      makePage('home', {
        nodes: [
          makeNode('home', 'low', { box: { x: 0, y: 0, w: 1, h: 1 } }),
          makeNode('home', 'deep', { box: { x: 0, y: 500, w: 1, h: 1 } }),
          makeNode('home', 'top', { box: { x: 0, y: 10, w: 1, h: 1 } }),
        ],
      }),
    ];

    const { result } = await lint({ cwd: process.cwd(), config, snapshots: { pages } });

    expect(result.issues.map((entry) => entry.message)).toEqual(['top', 'deep', 'low']);
  });
});
