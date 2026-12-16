import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { IIssue } from '@uiaudit/core';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { extractClusters, runCli, saveReview } from '../src/index';
import { memoryIo } from './helpers/index';

const termIssue = (data: Record<string, unknown>, message = ''): IIssue => ({
  ruleId: 'content/term-variants',
  category: 'content',
  severity: 'error',
  message,
  why: '',
  location: {
    pageId: null,
    url: null,
    viewport: null,
    pages: ['home', 'dash'],
    nodeIds: [],
    textIds: [],
    selectors: [],
    boxes: [],
  },
  fingerprint: 'abc',
  data,
});

describe('glossary', () => {
  let dir: string;

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'uiaudit-glossary-'));
  });

  afterEach(async () => rm(dir, { recursive: true, force: true }));

  it('extracts clusters from term-variant issues', () => {
    const clusters = extractClusters([
      termIssue({
        clusterId: 'operation-bulletin',
        canonical: 'Operation bulletin',
        variants: ['Operation bulletin', 'Bulletin', { text: 'OB' }],
      }),
      termIssue({}, '"Sign in" is called 2 different things: "Sign in", "Login"'),
    ]);

    expect(clusters).toEqual([
      {
        id: 'operation-bulletin',
        canonical: 'Operation bulletin',
        variants: ['Operation bulletin', 'Bulletin', 'OB'],
        pages: ['home', 'dash'],
        message: '',
      },
      {
        id: 'sign-in',
        canonical: 'Sign in',
        variants: ['Sign in', 'Login'],
        pages: ['home', 'dash'],
        message: '"Sign in" is called 2 different things: "Sign in", "Login"',
      },
    ]);
  });

  it('accepts a cluster into the glossary and keeps the rest of the context', async () => {
    await writeFile(join(dir, 'uiaudit.context.yaml'), '# product context\nproduct:\n  name: Ops\nglossary: []\n');

    await saveReview(
      dir,
      extractClusters([
        termIssue({ canonical: 'Operation bulletin', variants: ['Operation bulletin', 'Bulletin', 'OB'] }),
      ]),
    );

    const memory = memoryIo(dir);

    expect(await runCli(['glossary', 'accept', 'operation-bulletin'], memory.io)).toBe(0);

    const text = await readFile(join(dir, 'uiaudit.context.yaml'), 'utf8');

    expect(text).toContain('# product context');

    expect(parse(text)).toEqual({
      product: { name: 'Ops' },
      glossary: [{ term: 'Operation bulletin', avoid: ['Bulletin'], abbreviation: 'OB' }],
    });
  });

  it('saves distinct variants', async () => {
    await saveReview(
      dir,
      extractClusters([termIssue({ canonical: 'Bulletin', variants: ['Bulletin', 'Safety bulletin'] })]),
    );

    expect(await runCli(['glossary', 'accept', 'bulletin', '--distinct'], memoryIo(dir).io)).toBe(0);

    expect(parse(await readFile(join(dir, 'uiaudit.context.yaml'), 'utf8'))).toEqual({
      distinct: [['Bulletin', 'Safety bulletin']],
    });
  });

  it('fails clearly without a review', async () => {
    const memory = memoryIo(dir);

    expect(await runCli(['glossary', 'accept', 'x'], memory.io)).toBe(2);
    expect(memory.err()).toContain('uiaudit glossary review');
  });
});
