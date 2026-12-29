export const SKIPPED_TAGS = [
  'script',
  'style',
  'noscript',
  'template',
  'meta',
  'link',
  'head',
  'title',
  'base',
  'br',
  'wbr',
];

export const ATTRIBUTE_WHITELIST = [
  'id',
  'class',
  'href',
  'src',
  'type',
  'name',
  'role',
  'for',
  'tabindex',
  'lang',
  'title',
  'alt',
  'placeholder',
  'disabled',
  'required',
  'autocomplete',
  'target',
  'rel',
  'action',
  'method',
  'aria-label',
  'aria-labelledby',
  'aria-describedby',
  'aria-live',
  'aria-hidden',
  'aria-expanded',
  'aria-current',
  'aria-disabled',
  'aria-invalid',
  'aria-pressed',
  'aria-selected',
  'aria-checked',
  'aria-haspopup',
  'aria-controls',
  'data-testid',
  'data-component',
  'data-uiaudit-disable',
];

export const INTERACTIVE_ROLES = [
  'button',
  'link',
  'checkbox',
  'radio',
  'switch',
  'tab',
  'menuitem',
  'menuitemcheckbox',
  'menuitemradio',
  'option',
  'combobox',
  'textbox',
  'searchbox',
  'slider',
  'spinbutton',
  'treeitem',
];

export const MAX_NODE_TEXT_LENGTH = 300;

export const DESCRIBE_ELEMENT_OPTIONS = {
  buttonInputTypes: ['button', 'submit', 'reset'],
  editableSelector: 'textarea,[contenteditable]:not([contenteditable="false"])',
};

export const DISABLE_ANIMATIONS_CSS =
  '*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important;scroll-behavior:auto!important}';

export const EVALUATE_NAME_SHIM = 'globalThis.__name = globalThis.__name || ((fn) => fn);';

export const NEIGHBOUR_RADIUS = 2;

export const IMPLICIT_ROLES: Record<string, string> = {
  button: 'button',
  summary: 'button',
  select: 'combobox',
  textarea: 'textbox',
  img: 'img',
  nav: 'navigation',
  main: 'main',
  header: 'banner',
  footer: 'contentinfo',
  aside: 'complementary',
  form: 'form',
  ul: 'list',
  ol: 'list',
  li: 'listitem',
  table: 'table',
  dialog: 'dialog',
  label: 'label',
  h1: 'heading',
  h2: 'heading',
  h3: 'heading',
  h4: 'heading',
  h5: 'heading',
  h6: 'heading',
  section: 'region',
  article: 'article',
  p: 'paragraph',
  hr: 'separator',
};
