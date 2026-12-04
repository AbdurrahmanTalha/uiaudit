import { describe, expect, it } from 'vitest';
import { fingerprintIssue, lint, stableHash } from '../src/index.js';
import type { IPageSnapshot, IUiauditConfig } from '../src/index.js';
import { makeNode, makePage, makePlugin, makeRule, makeText } from './helpers/index.js';

const rule = makeRule('test/fp', (ctx) => ({
  'node[role=button]': (node) => ctx.report({ message: `Button at ${node.box.x}`, nodeIds: [node.id], textIds: [`t-${node.id}`] }),
}));
const config: IUiauditConfig = { plugins: [makePlugin({ name: 'test', rules: [rule] })], rules: { 'test/fp': 'warn' } };

const pageWith = (box: { x: number; y: number }, text: string, viewportName = 'desktop'): IPageSnapshot =>
  makePage('home', {
    viewport: { name: viewportName, width: 1000, height: 800 },
    nodes: [makeNode('home', 'btn', { role: 'button', text, box: { ...box, w: 50, h: 20 } })],
    text: [makeText('home', 't-btn', 'btn', { role: 'button', text })],
  });

const fingerprintOf = async (page: IPageSnapshot): Promise<string> =>
  (await lint({ cwd: process.cwd(), config, snapshots: { pages: [page] } })).result.issues[0]?.fingerprint ?? '';

describe('fingerprints', () => {
  it('produces short sha1 hashes', () => {
    expect(stableHash('abc')).toBe('a9993e364706816a');
  });

  it('ignores pixel positions, viewport and whitespace or case changes', async () => {
    const original = await fingerprintOf(pageWith({ x: 0, y: 0 }, 'Save'));
    expect(await fingerprintOf(pageWith({ x: 40, y: 300 }, 'Save'))).toBe(original);
    expect(await fingerprintOf(pageWith({ x: 0, y: 0 }, '  save ', 'mobile'))).toBe(original);
  });

  it('changes with text, rule, page or key', async () => {
    const original = await fingerprintOf(pageWith({ x: 0, y: 0 }, 'Save'));
    expect(await fingerprintOf(pageWith({ x: 0, y: 0 }, 'Submit'))).not.toBe(original);
    const base = { ruleId: 'r/a', pages: ['p'], nodePaths: ['body>a'], texts: ['x'], message: 'm' };
    expect(fingerprintIssue(base)).not.toBe(fingerprintIssue({ ...base, ruleId: 'r/b' }));
    expect(fingerprintIssue(base)).not.toBe(fingerprintIssue({ ...base, pages: ['q'] }));
    expect(fingerprintIssue(base)).not.toBe(fingerprintIssue({ ...base, key: 'k' }));
    expect(fingerprintIssue(base)).toBe(fingerprintIssue({ ...base, message: 'other message' }));
    expect(fingerprintIssue({ ...base, pages: ['a', 'b'] })).toBe(fingerprintIssue({ ...base, pages: ['b', 'a'] }));
  });
});
