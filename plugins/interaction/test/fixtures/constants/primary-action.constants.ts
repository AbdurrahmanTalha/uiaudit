export const BUTTON_CSS = [
  '.primary { background: #2563eb; color: #fff; border: 0; padding: 12px 24px; font-size: 16px; }',
  '.secondary { background: transparent; color: #2563eb; border: 1px solid #2563eb; padding: 12px 24px; font-size: 16px; }',
].join('\n');

export const ONE_PRIMARY_HTML = '<button class="primary">Publish</button><button class="secondary">Save draft</button>';

export const TWO_PRIMARY_HTML = '<button class="primary">Publish</button><button class="primary">Save</button>';

export const NO_PRIMARY_HTML = '<button class="secondary">Publish</button><button class="secondary">Save</button>';

export const REPEATED_PRIMARY_HTML =
  '<button class="primary">Sign up</button><p>Text</p><button class="primary">Sign up</button>';
