import type { Metadata } from 'next';

export const SITE_NAME = 'uiaudit';
export const SITE_METADATA: Metadata = {
  title: { default: SITE_NAME, template: `%s | ${SITE_NAME}` },
  description: 'A linter for rendered web pages.',
};
export const DOCS_BASE_URL = '/docs';
export const REPOSITORY_URL = 'https://github.com/AbdurrahmanTalha/uiaudit';
