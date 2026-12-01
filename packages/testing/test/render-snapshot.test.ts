import { afterAll, describe, expect, it } from 'vitest';
import { closeTestHarness, renderSnapshot, toFixtureDocument } from '@uiaudit/testing';
import { BUTTON_CSS } from './fixtures/index.js';

afterAll(closeTestHarness);

describe('renderSnapshot', () => {
  it('renders a fragment with css into a page snapshot', async () => {
    const snapshot = await renderSnapshot('<button class="primary">Save</button>', { css: BUTTON_CSS, pageId: 'save' });
    const button = snapshot.nodes.find((node) => node.tag === 'button');
    expect(snapshot.pageId).toBe('save');
    expect(snapshot.viewport.name).toBe('desktop');
    expect(button?.styles.background).toContain('0, 80, 216');
    expect(snapshot.text.some((unit) => unit.role === 'button' && unit.text === 'Save')).toBe(true);
  });

  it('uses the requested viewport', async () => {
    const snapshot = await renderSnapshot('<p>Hi</p>', { viewport: 'mobile' });
    expect(snapshot.viewport.name).toBe('mobile');
  });

  it('keeps full documents and injects css into the head', () => {
    const document = toFixtureDocument('x', '<html><head><title>T</title></head><body></body></html>', 'p{}');
    expect(document).toContain('<style>p{}</style></head>');
    expect(document).toContain('<title>T</title>');
  });
});
