import { pino } from 'pino';
import { describe, expect, it } from 'vitest';
import type { IFix, IUiauditConfig } from '../src/index';
import { lint } from '../src/index';
import { makeNode, makePage, makePlugin, makeRule, makeText } from './helpers/index';

const page = makePage('home', {
  nodes: [
    makeNode('home', 'btn', { tag: 'button', role: 'button', interactive: true, text: 'Save' }),
    makeNode('home', 'link', { tag: 'a', role: 'link', interactive: true, text: 'Docs' }),
    makeNode('home', 'para', { tag: 'p', text: 'Hello' }),
  ],
  text: [
    makeText('home', 't-btn', 'btn', { role: 'button', text: 'Save' }),
    makeText('home', 't-err', 'para', { role: 'error', text: 'Oops' }),
    makeText('home', 't-body', 'para', { role: 'body', text: 'Hello' }),
  ],
});

describe('visitor dispatch', () => {
  it('filters visitors by selector keys in a single traversal', async () => {
    const seen: string[] = [];

    const rule = makeRule('test/selectors', () => ({
      'node[role=button]': (node) => {
        seen.push(`role:${node.id}`);
      },
      'node[tag=a]': (node) => {
        seen.push(`tag:${node.id}`);
      },
      'node[interactive]': (node) => {
        seen.push(`interactive:${node.id}`);
      },
      'text[role=error|button]': (text) => {
        seen.push(`text:${text.id}`);
      },
      page: (snapshot) => {
        seen.push(`page:${snapshot.pageId}`);
      },
      siteEnd: () => {
        seen.push('siteEnd');
      },
    }));

    const config: IUiauditConfig = {
      plugins: [makePlugin({ name: 'test', rules: [rule] })],
      rules: { 'test/selectors': 'warn' },
    };

    await lint({ cwd: process.cwd(), config, snapshots: { pages: [page] } });

    expect(seen).toEqual([
      'page:home',
      'role:btn',
      'interactive:btn',
      'tag:link',
      'interactive:link',
      'text:t-btn',
      'text:t-err',
      'siteEnd',
    ]);
  });

  it('fills issue fields from the engine', async () => {
    const rule = makeRule('test/report', (ctx) => ({
      'node[role=button]': (node) => ctx.report({ message: 'bad button', nodeIds: [node.id], textIds: ['t-btn'] }),
    }));

    const config: IUiauditConfig = {
      plugins: [makePlugin({ name: 'test', rules: [rule] })],
      rules: { 'test/report': 'error' },
    };

    const { result } = await lint({
      cwd: process.cwd(),
      config,
      snapshots: { pages: [{ ...page, file: '/tmp/home.html' }] },
    });

    const issue = result.issues[0];

    expect(issue).toMatchObject({
      ruleId: 'test/report',
      category: 'physical',
      severity: 'error',
      why: 'test/report matters',
      location: {
        pageId: 'home',
        url: 'http://localhost/home',
        viewport: 'desktop',
        selectors: ['#btn'],
        file: '/tmp/home.html',
      },
    });

    expect(issue?.fingerprint).toMatch(/^[0-9a-f]{16}$/);
    expect(result.rules.map((r) => r.id)).toContain('test/report');
  });

  it('reduces fixes from older plugins to a suggestion', async () => {
    const legacyFix = { kind: 'html', text: 'Add alt=""', patch: { selector: 'img', op: 'set-attr' } };
    const rule = makeRule('test/legacy', (ctx) => ({
      page: () => ctx.report({ message: 'legacy', fix: legacyFix as unknown as IFix }),
    }));

    const config: IUiauditConfig = {
      plugins: [makePlugin({ name: 'test', rules: [rule] })],
      rules: { 'test/legacy': 'warn' },
    };

    const { result } = await lint({ cwd: process.cwd(), config, snapshots: { pages: [page] } });

    expect(result.issues[0]?.fix).toEqual({ kind: 'suggestion', text: 'Add alt=""' });
  });

  it('applies per-page overrides by page id and url path', async () => {
    const rule = makeRule('test/page', (ctx) => ({ page: () => ctx.report({ message: 'page issue' }) }), {
      scope: 'page',
    });

    const config: IUiauditConfig = {
      plugins: [makePlugin({ name: 'test', rules: [rule] })],
      rules: { 'test/page': 'warn' },
      overrides: [
        { pages: ['legal/*'], rules: { 'test/page': 'off' } },
        { pages: ['/checkout/**'], rules: { 'test/page': 'error' } },
      ],
    };

    const pages = [
      makePage('home'),
      makePage('legal/terms'),
      makePage('pay', { url: 'http://localhost/checkout/pay' }),
    ];

    const { result } = await lint({ cwd: process.cwd(), config, snapshots: { pages } });

    expect(result.issues.map((issue) => [issue.location.pageId, issue.severity])).toEqual([
      ['pay', 'error'],
      ['home', 'warning'],
    ]);
  });

  it('skips rules with unmet requirements with one notice', async () => {
    const needsContext = makeRule('test/ctx', () => ({}), { requires: ['context'] });
    const needsFlows = makeRule('test/flows', () => ({}), { requires: ['flows'] });

    const config: IUiauditConfig = {
      plugins: [makePlugin({ name: 'test', rules: [needsContext, needsFlows] })],
      rules: { 'test/ctx': 'warn', 'test/flows': 'warn' },
    };

    const logs: { level: number; msg: string }[] = [];
    const logger = pino({}, { write: (line: string) => logs.push(JSON.parse(line)) });
    const { result } = await lint({ cwd: process.cwd(), config, snapshots: { pages: [page] }, logger });
    const warnings = logs.filter((entry) => entry.level === pino.levels.values.warn).map((entry) => entry.msg);

    expect(warnings).toEqual(result.notices);

    expect(result.notices).toEqual([
      'Skipped 1 rule(s) that need a context file (uiaudit.context.yaml): test/ctx.',
      'Skipped 1 rule(s) that need flows (add them to the flows source in your config): test/flows.',
    ]);
  });
});
