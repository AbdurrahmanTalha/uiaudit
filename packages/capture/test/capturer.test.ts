import { copyFileSync, mkdtempSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { ICaptureOptions, ICapturer, TProductContext } from '@uiaudit/core';
import { pino } from 'pino';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createCapturer } from '../src/index';
import { FIXTURES_DIR } from './helpers/index';

const DESKTOP = { name: 'desktop', width: 1200, height: 800 };
const MOBILE = { name: 'mobile', width: 390, height: 844 };

const optionsFor = (cwd: string, overrides: Partial<ICaptureOptions> = {}): ICaptureOptions => ({
  cwd,
  viewports: [DESKTOP],
  extractors: [],
  context: null,
  outDir: join(cwd, 'out'),
  states: false,
  a11y: false,
  ...overrides,
});

const bookingFlow = (steps: { page: string; do: string[] }[]) =>
  ({ name: 'Book an appointment', goal: 'Book for 6 June', steps }) as TProductContext['flows'][number];

describe('createCapturer', () => {
  let capturer: ICapturer;
  const cwd = mkdtempSync(join(tmpdir(), 'uiaudit-capture-'));

  beforeAll(() => {
    capturer = createCapturer();
    copyFileSync(join(FIXTURES_DIR, 'flow.html'), join(cwd, 'flow.html'));
    copyFileSync(join(FIXTURES_DIR, 'basic.html'), join(cwd, 'basic.html'));
  });

  afterAll(async () => capturer.close());

  it('captures local files over http for every viewport', async () => {
    const result = await capturer.capture(
      [{ id: 'basic', url: 'basic.html' }],
      optionsFor(cwd, { viewports: [DESKTOP, MOBILE], states: true }),
    );

    expect(result.errors).toEqual([]);
    expect(result.pages.map((page) => page.viewport.name).sort()).toEqual(['desktop', 'mobile']);
    expect(result.pages[0].url).toMatch(/^http:\/\/127\.0\.0\.1:\d+\/basic\.html$/);
    expect(result.pages[0].file).toBe('basic.html');
    expect(readdirSync(join(cwd, 'out', 'screenshots')).length).toBe(2);
  });

  it('runs page actions before snapshotting', async () => {
    const result = await capturer.capture(
      [
        {
          id: 'pick-time',
          url: 'flow.html',
          do: ["click role=button[name='Book an appointment']", 'fill label=Email with a@b.co'],
        },
      ],
      optionsFor(cwd),
    );

    expect(result.errors).toEqual([]);

    const headings = result.pages[0].text.filter((unit) => unit.role === 'heading').map((unit) => unit.text);

    expect(headings).toEqual(['Pick a time']);
  });

  it('reports a failing page action as a capture error', async () => {
    const result = await capturer.capture(
      [{ id: 'broken', url: 'flow.html', do: ['click text=Nope'] }],
      optionsFor(cwd),
    );

    expect(result.pages).toEqual([]);
    expect(result.errors[0]).toMatchObject({ code: 'capture-failed', target: 'broken' });
    expect(result.errors[0].message).toContain('click text=Nope');
  }, 30000);

  it('runs flows in one tab, snapshotting before each step', async () => {
    const flow = bookingFlow([
      { page: 'home', do: ["click role=button[name='Book an appointment']"] },
      {
        page: 'pick-time',
        do: ['fill label=Email with sam@example.com', 'click text=6 June', "click role=button[name='Continue']"],
      },
      { page: 'confirm', do: [] },
    ]);

    const result = await capturer.capture([{ id: 'flow:book', url: 'flow.html', flow }], optionsFor(cwd));

    expect(result.errors).toEqual([]);

    const [run] = result.flows;

    expect(run.name).toBe('Book an appointment');
    expect(run.steps.map((step) => step.pageId)).toEqual(['home', 'pick-time', 'confirm']);
    expect(run.steps[0].actionTaken).toBe("click role=button[name='Book an appointment']");
    expect(run.steps[0].triggerLabel).toBe('Book an appointment');
    expect(run.steps[1].triggerLabel).toBe('Continue');

    const confirmText = run.steps[2].snapshot.text.map((unit) => unit.text);

    expect(confirmText).toContain('Confirm your booking');
    expect(confirmText).toContain('Booking for sam@example.com');
    expect(run.steps.every((step) => step.error === undefined)).toBe(true);
  });

  it('stops a flow at a broken step and records the error', async () => {
    const flow = bookingFlow([
      { page: 'home', do: ['click text=Does not exist'] },
      { page: 'pick-time', do: [] },
    ]);

    const result = await capturer.capture([{ id: 'flow:broken', url: 'flow.html', flow }], optionsFor(cwd));
    const [run] = result.flows;

    expect(run.steps).toHaveLength(1);
    expect(run.steps[0].error).toContain('Action "click text=Does not exist" failed');
  }, 30000);

  it('logs pages, flows and logins as they fail', async () => {
    const logs: { level: number; msg: string }[] = [];
    const logger = pino({}, { write: (line: string) => logs.push(JSON.parse(line)) });
    const flow = bookingFlow([{ page: 'home', do: ['click text=Nope'] }]);

    await capturer.capture(
      [
        { id: 'nowhere', url: '/relative' },
        { id: 'offline', url: 'http://127.0.0.1:1/' },
        { id: 'flow:broken', url: 'flow.html', flow },
        { id: 'private', url: 'basic.html', profile: 'ghost' },
      ],
      optionsFor(cwd, { auth: { profiles: {} }, logger }),
    );

    const failures = logs.filter((entry) => entry.level === pino.levels.values.error).map((entry) => entry.msg);

    expect(failures).toHaveLength(4);
    expect(failures).toContainEqual(expect.stringContaining("nowhere: Cannot resolve '/relative'"));
    expect(failures).toContainEqual(expect.stringContaining('offline: '));
    expect(failures).toContainEqual(expect.stringContaining('flow:broken at home: Action "click text=Nope"'));
    expect(failures).toContain("Login 'ghost': Unknown auth profile 'ghost'.");
    expect(failures.every((message) => !message.includes('\n'))).toBe(true);
  }, 30000);

  it('reports unresolvable targets', async () => {
    const result = await capturer.capture([{ id: 'nowhere', url: '/relative' }], optionsFor(cwd));

    expect(result.errors[0]).toMatchObject({ code: 'navigation-failed', target: 'nowhere' });
  });
});
