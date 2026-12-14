import { existsSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { IPageSnapshot, TProductContext } from '@uiaudit/core';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { snapshotPage } from '../src/index';
import { createFixtureHarness } from './helpers/index';
import type { IFixtureHarness } from './types/index';

const VIEWPORT = { name: 'desktop', width: 1000, height: 800 };
const CONTEXT = { locked: [{ selector: '[data-legal]' }, { pattern: '£\\d+' }] } as unknown as TProductContext;

describe('snapshotPage', () => {
  let harness: IFixtureHarness;
  let snapshot: IPageSnapshot;
  const outDir = mkdtempSync(join(tmpdir(), 'uiaudit-snap-'));

  beforeAll(async () => {
    harness = await createFixtureHarness();

    const page = await harness.open('basic.html');

    snapshot = await snapshotPage(page, {
      pageId: 'home',
      viewport: VIEWPORT,
      context: CONTEXT,
      outDir,
      extractors: [
        { id: 'heading-count', inPage: () => document.querySelectorAll('h1, h2').length },
        { id: 'page-url', onPage: async (page) => page.url() },
      ],
    });
  });

  afterAll(async () => harness.close());

  const nodeByText = (text: string) => snapshot.nodes.find((node) => node.text === text);
  const unitByText = (text: string) => snapshot.text.find((unit) => unit.text === text);

  it('extracts visible nodes with stable ids and parents', () => {
    expect(snapshot.title).toBe('Clinic home');
    expect(snapshot.nodes[0].tag).toBe('body');
    expect(snapshot.nodes[0].parentId).toBeNull();

    const heading = nodeByText('Book a clinic appointment')!;

    expect(heading.role).toBe('heading');
    expect(heading.parentId).toBe(snapshot.nodes.find((node) => node.tag === 'main')!.id);
    expect(heading.path).toBe('html[1]/body[1]/main[1]/h1[1]');
    expect(heading.styles.fontSize).toBeGreaterThan(20);
    expect(snapshot.nodes.some((node) => node.text === 'Invisible text')).toBe(false);
    expect(new Set(snapshot.nodes.map((node) => node.id)).size).toBe(snapshot.nodes.length);
  });

  it('infers roles, including padded links with a background as buttons', () => {
    const cta = nodeByText('Book an appointment')!;

    expect(cta.role).toBe('button');
    expect(cta.interactive).toBe(true);
    expect(cta.attrs.href).toBe('/book.html');
    expect(nodeByText('Read more')!.role).toBe('link');
    expect(snapshot.nodes.find((node) => node.tag === 'input')!.role).toBe('textbox');
    expect(snapshot.nodes.find((node) => node.tag === 'img')!.role).toBe('img');
  });

  it('builds unique selectors', async () => {
    const page = await harness.open('basic.html');

    for (const node of snapshot.nodes.slice(0, 25)) {
      expect(await page.locator(node.selector).count(), node.selector).toBe(1);
    }
  });

  it('extracts text units with roles, sections, destinations and locks', () => {
    expect(snapshot.text.find((unit) => unit.role === 'title')!.text).toBe('Clinic home');
    expect(unitByText('About us')!.role).toBe('nav');
    expect(unitByText('Book an appointment')!.role).toBe('button');
    expect(unitByText('Book an appointment')!.destination).toBe(`${harness.server.url}/book.html`);
    expect(unitByText('Read more')!.role).toBe('link');
    expect(unitByText('Read more')!.destination).toBe(`${harness.server.url}/next.html`);
    expect(unitByText('Read more')!.section).toBe('Book a clinic appointment');
    expect(unitByText('Choose a time that suits you.')!.role).toBe('body');
    expect(unitByText('Email')!.role).toBe('label');
    expect(unitByText('you@example.com')!.role).toBe('placeholder');
    expect(unitByText('We never share your email.')!.role).toBe('helper');
    expect(unitByText('Enter a valid email')!.role).toBe('error');
    expect(unitByText('Continue')!.role).toBe('button');
    expect(unitByText('Continue')!.destination).toBe(`${harness.server.url}/submit`);
    expect(unitByText('Send the form')!.role).toBe('tooltip');
    expect(unitByText('Clinic logo')!.role).toBe('alt');
    expect(unitByText('No appointments yet')!.role).toBe('empty-state');
    expect(unitByText('Costs £20 per visit')!.locked).toBe(true);
    expect(unitByText('Terms apply to all bookings.')!.locked).toBe(true);
    expect(unitByText('Choose a time that suits you.')!.locked).toBe(false);
    expect(unitByText('Choose a time that suits you.')!.neighbours!.length).toBeGreaterThan(0);
    expect(snapshot.text.some((unit) => unit.text === 'time')).toBe(false);
  });

  it('records suppression directives and marks suppressed subtrees', () => {
    expect(snapshot.suppressions).toHaveLength(2);

    const subtree = snapshot.suppressions.find((directive) => directive.kind === 'subtree')!;

    expect(subtree.rules).toEqual(['spacing/off-scale', 'component/drift']);

    const comment = snapshot.suppressions.find((directive) => directive.kind === 'next-element')!;

    expect(comment.rules).toEqual(['content/length']);
    expect(comment.reason).toBe('legal wording, approved by counsel');
    expect(comment.nodeId).toBe(snapshot.nodes.find((node) => node.attrs.id === 'next-suppressed')!.id);
    expect(nodeByText('Inner suppressed paragraph')!.suppressed![0].directiveId).toBe(subtree.id);
    expect(nodeByText('Suppressed area')!.suppressed![0].kind).toBe('subtree');
    expect(nodeByText('Read more')!.suppressed).toBeUndefined();
  });

  it('captures hover and focus state changes for interactive nodes', () => {
    const cta = nodeByText('Book an appointment')!;

    expect(cta.states!.hover!.background).toBe('rgb(0, 60, 150)');

    const button = snapshot.nodes.find((node) => node.tag === 'button')!;

    expect(button.states!.focus!.outline).toContain('rgb(255, 0, 0)');
    expect(button.states!.hover!.background).toBe('rgb(10, 80, 10)');
    expect(nodeByText('Read more')!.states!.hover).toEqual({});
  });

  it('runs axe, takes a screenshot, hashes html and runs extractors', () => {
    expect(snapshot.a11y).not.toBeNull();
    expect(Array.isArray(snapshot.a11y!.violations)).toBe(true);
    expect(existsSync(snapshot.screenshot)).toBe(true);
    expect(snapshot.html).toContain('Book a clinic appointment');
    expect(snapshot.htmlHash).toMatch(/^[0-9a-f]{16}$/);
    expect(snapshot.ext['heading-count']).toBe(2);
    expect(snapshot.ext['page-url']).toBe(`${harness.server.url}/basic.html`);
  });
});
