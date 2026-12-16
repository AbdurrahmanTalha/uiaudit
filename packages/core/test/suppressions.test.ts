import { describe, expect, it } from 'vitest';
import type { IPageSnapshot, IUiauditConfig } from '../src/index';
import { lint } from '../src/index';
import { makeDirective, makeNode, makePage, makePlugin, reportEveryNodeRule } from './helpers/index';

const plugin = makePlugin({ name: 'test', rules: [reportEveryNodeRule('test/a'), reportEveryNodeRule('test/b')] });
const baseConfig: IUiauditConfig = { plugins: [plugin], rules: { 'test/a': 'warn', 'test/b': 'warn' } };

const treePage = (overrides: Partial<IPageSnapshot> = {}): IPageSnapshot =>
  makePage('home', {
    nodes: [
      makeNode('home', 'wrap', { attrs: { id: 'wrap', class: 'widget third-party' } }),
      makeNode('home', 'child', { parentId: 'wrap' }),
      makeNode('home', 'other'),
    ],
    ...overrides,
  });

const ruleNodePairs = (issues: { ruleId: string; location: { nodeIds: string[] } }[]): string[] =>
  issues.map((issue) => `${issue.ruleId}@${issue.location.nodeIds.join(',')}`).sort();

describe('inline suppressions', () => {
  it('suppresses a whole subtree for listed rules', async () => {
    const page = treePage({ suppressions: [makeDirective('d1', 'wrap', ['test/a'])] });
    const { result } = await lint({ cwd: process.cwd(), config: baseConfig, snapshots: { pages: [page] } });

    expect(ruleNodePairs(result.issues)).toEqual(['test/a@other', 'test/b@child', 'test/b@other', 'test/b@wrap']);
    expect(result.summary.suppressed).toBe(2);
    expect(result.summary.staleSuppressions).toBe(0);
  });

  it('limits next-element directives to the element itself', async () => {
    const page = treePage({ suppressions: [makeDirective('d1', 'wrap', ['test/a'], 'next-element')] });
    const { result } = await lint({ cwd: process.cwd(), config: baseConfig, snapshots: { pages: [page] } });

    expect(ruleNodePairs(result.issues).filter((pair) => pair.startsWith('test/a'))).toEqual([
      'test/a@child',
      'test/a@other',
    ]);
  });

  it('honours node.suppressed marks filled by capture', async () => {
    const page = treePage();

    const marked = {
      ...page,
      nodes: page.nodes.map((node) =>
        node.id === 'other'
          ? { ...node, suppressed: [{ rules: [], kind: 'subtree' as const, directiveId: 'm1' }] }
          : node,
      ),
    };

    const { result } = await lint({ cwd: process.cwd(), config: baseConfig, snapshots: { pages: [marked] } });

    expect(ruleNodePairs(result.issues).some((pair) => pair.endsWith('@other'))).toBe(false);
  });

  it('does not flag suppressions for rules that did not run', async () => {
    const page = treePage({
      suppressions: [
        makeDirective('used', 'wrap', ['test/a', 'test/not-loaded']),
        makeDirective('off-rule', 'other', ['test/b'], 'next-element'),
      ],
    });

    const config: IUiauditConfig = { ...baseConfig, rules: { 'test/a': 'warn', 'test/b': 'off' } };
    const { result } = await lint({ cwd: process.cwd(), config, snapshots: { pages: [page] } });

    expect(result.issues.filter((issue) => issue.ruleId === 'core/unused-suppression')).toEqual([]);
  });

  it('flags a suppression whose rule ran but found nothing', async () => {
    const page = makePage('home', {
      nodes: [makeNode('home', 'clean', { tag: 'span' }), makeNode('home', 'flagged', { tag: 'button' })],
      suppressions: [makeDirective('d-clean', 'clean', ['test/buttons'], 'next-element')],
    });

    const buttons = makePlugin({
      name: 'test',
      rules: [
        {
          ...reportEveryNodeRule('test/buttons'),
          create: (ctx) => ({ 'node[tag=button]': (node) => ctx.report({ message: 'b', nodeIds: [node.id] }) }),
        },
      ],
    });

    const { result, exitCode } = await lint({
      cwd: process.cwd(),
      config: { plugins: [buttons], rules: { 'test/buttons': 'info' } },
      snapshots: { pages: [page] },
    });

    const stale = result.issues.filter((issue) => issue.ruleId === 'core/unused-suppression');

    expect(stale).toHaveLength(1);

    expect(stale[0]).toMatchObject({
      severity: 'warning',
      location: { nodeIds: ['clean'] },
      data: { directiveId: 'd-clean', rules: ['test/buttons'] },
    });

    expect(result.summary.staleSuppressions).toBe(1);
    expect(exitCode).toBe(0);
  });
});

describe('config ignore', () => {
  it('ignores by selector including descendants', async () => {
    const config: IUiauditConfig = { ...baseConfig, ignore: [{ selector: '.third-party' }] };
    const { result } = await lint({ cwd: process.cwd(), config, snapshots: { pages: [treePage()] } });

    expect(ruleNodePairs(result.issues)).toEqual(['test/a@other', 'test/b@other']);
    expect(result.summary.suppressed).toBe(4);
  });

  it('ignores by rules and pages', async () => {
    const config: IUiauditConfig = { ...baseConfig, ignore: [{ rules: ['test/b'] }, { pages: ['admin/*'] }] };
    const pages = [treePage(), makePage('admin/users', { nodes: [makeNode('admin/users', 'x')] })];
    const { result } = await lint({ cwd: process.cwd(), config, snapshots: { pages } });

    expect(new Set(result.issues.map((issue) => issue.ruleId))).toEqual(new Set(['test/a']));
    expect(result.issues.every((issue) => issue.location.pageId === 'home')).toBe(true);
  });

  it('supports rule globs in ignore entries', async () => {
    const config: IUiauditConfig = { ...baseConfig, ignore: [{ rules: ['test/*'], selector: '#other' }] };
    const { result } = await lint({ cwd: process.cwd(), config, snapshots: { pages: [treePage()] } });

    expect(ruleNodePairs(result.issues).some((pair) => pair.endsWith('@other'))).toBe(false);
  });
});
