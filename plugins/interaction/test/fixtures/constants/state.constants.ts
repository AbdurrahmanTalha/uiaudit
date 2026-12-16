export const FOCUS_RING_CSS =
  'button:focus { outline: 2px solid #2563eb; } a:focus { box-shadow: 0 0 0 3px #93c5fd; outline: none; }';

export const NO_FOCUS_CSS = 'button, button:focus, button:focus-visible { outline: none; box-shadow: none; }';

export const HOVER_BUTTON_CSS = [
  '.cta { background: #2563eb; color: #fff; border: 0; padding: 8px 16px; border-radius: 4px; cursor: pointer; }',
  '.cta:hover { background: #1d4ed8; }',
  '.cta.flat:hover { background: #2563eb; }',
].join('\n');

export const CONSISTENT_HOVER_HTML =
  '<button class="cta">Save</button><button class="cta">Send</button><button class="cta">Share</button>';

export const INCONSISTENT_HOVER_HTML =
  '<button class="cta">Save</button><button class="cta">Send</button><button class="cta flat">Share</button>';
