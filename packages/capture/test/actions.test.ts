import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { parseAction, redactFillValue, runAction, runActions } from '../src/index';
import { createFixtureHarness } from './helpers/index';
import type { IFixtureHarness } from './types/index';

describe('redactFillValue', () => {
  it.each([
    ['fill label=Password with hunter2', 'details hidden to protect the filled value'],
    ['fill label=Password with hun"ter\\2', 'details hidden to protect the filled value'],
    ['fill label=Password with 0', 'details hidden to protect the filled value'],
    ['click css=.missing', 'Timeout 500ms exceeded.'],
    ['fill label=Password', 'Timeout 500ms exceeded.'],
    ['fill label=Password with ""', 'Timeout 500ms exceeded.'],
  ])('redacts the error of "%s" as "%s"', (action, expected) => {
    expect(redactFillValue('Timeout 500ms exceeded.', action)).toBe(expected);
  });
});

describe('parseAction', () => {
  it('parses clicks, fills, presses and waits', () => {
    expect(parseAction("click role=button[name='Book an appointment']")).toEqual({
      verb: 'click',
      raw: "click role=button[name='Book an appointment']",
      target: "role=button[name='Book an appointment']",
    });

    expect(parseAction('fill label=Email with foo@bar.com')).toMatchObject({
      verb: 'fill',
      target: 'label=Email',
      value: 'foo@bar.com',
    });

    expect(parseAction('fill role=textbox[name=\'Sign in with code\'] with "1234"')).toMatchObject({
      target: "role=textbox[name='Sign in with code']",
      value: '1234',
    });

    expect(parseAction('press Enter')).toMatchObject({ verb: 'press', value: 'Enter' });
    expect(parseAction('wait 500')).toMatchObject({ verb: 'wait', value: '500' });
    expect(parseAction('click css=.x')).toMatchObject({ verb: 'click', target: 'css=.x' });
  });

  it('rejects unknown verbs and missing values', () => {
    expect(() => parseAction('tap text=Go')).toThrow(/Unknown action/);
    expect(() => parseAction('fill label=Email')).toThrow(/needs a value/);
  });
});

describe('runAction', () => {
  let harness: IFixtureHarness;

  beforeAll(async () => {
    harness = await createFixtureHarness();
  });

  afterAll(async () => harness.close());

  it('maps locator syntaxes to Playwright and reports trigger labels', async () => {
    const page = await harness.open('flow.html');
    const result = await runAction(page, "click role=button[name='Book an appointment']");

    expect(result.triggerLabel).toBe('Book an appointment');
    await runAction(page, 'fill label=Email with x@y.z');
    expect(await page.inputValue('#email')).toBe('x@y.z');
    await runAction(page, 'click text=6 June');
    expect(await page.getAttribute('text=6 June', 'data-chosen')).toBe('yes');
    await runAction(page, 'press Tab');
    await runAction(page, 'wait 10');
    await runAction(page, 'click css=#pick-time button:nth-of-type(2)');
    expect(await page.isVisible('text=Confirm your booking')).toBe(true);
  });

  it('stops at the first failing action', async () => {
    const page = await harness.open('flow.html');

    const result = await runActions(
      page,
      ["click role=button[name='Book an appointment']", 'click css=.missing', 'click text=6 June'],
      { timeout: 500 },
    );

    expect(result.error).toContain('Action "click css=.missing" failed');
    expect(result.actionTaken).toBe("click role=button[name='Book an appointment']; click css=.missing");
  });

  it.each([
    ['fill label=Missing with hunter2', 'fill label=Missing with ***'],
    ['fill label=Missing with hun"ter2', 'fill label=Missing with ***'],
    ["fill label=Don't with hunter2", 'fill ***'],
    ['fill label=Password With hunter2', 'fill ***'],
    ['fill label=Password hunter2', 'fill ***'],
    ['fil label=Password with hunter2', 'fil label=Password with ***'],
    ['fil label=Password hunter2', 'fil ***'],
  ])('hides the typed value when "%s" fails', async (action, hidden) => {
    const page = await harness.open('flow.html');
    const result = await runActions(page, [action], { timeout: 500 });

    expect(result.actionTaken).toBe(hidden);
    expect(result.error).toContain(`Action "${hidden}" failed`);
    expect(result.error).not.toMatch(/hun"?ter/);
  });

  it('hides the typed value of a successful fill, also from the next trigger label', async () => {
    const page = await harness.open('flow.html');

    const result = await runActions(
      page,
      ["click role=button[name='Book an appointment']", 'fill label=Email with hunter2', 'click label=Email'],
      { timeout: 500 },
    );

    expect(result.actionTaken).toContain('fill label=Email with ***');
    expect(JSON.stringify(result)).not.toContain('hunter2');
  });

  it.each(['<textarea aria-labelledby="x"></textarea>', '<div contenteditable="true"></div>'])(
    'keeps text typed into %s out of the trigger label',
    async (markup) => {
      const page = await harness.open('flow.html');

      await page.setContent(`<div id="field">${markup}</div>`);

      const result = await runActions(page, ['fill css=#field > * with hunter2', 'click css=#field > *'], {
        timeout: 500,
      });

      expect(result.error).toBeUndefined();
      expect(JSON.stringify(result)).not.toContain('hunter2');
    },
  );
});
