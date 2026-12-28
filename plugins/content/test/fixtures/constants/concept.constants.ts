import type { ISiteIndex } from '@uiaudit/plugin-content';

export const SPELLING_SITE = {
  contact: '<h1>Contact</h1><p>Send us an email any time.</p>',
  account: '<h1>Account</h1><p>Check your e-mail for the code.</p>',
};

export const EMPTY_SITE_INDEX: ISiteIndex = {
  viewport: null,
  pages: [],
  pageByUrl: {},
  components: {},
  terms: {},
  definitions: [],
  actions: {},
  nav: {},
};
