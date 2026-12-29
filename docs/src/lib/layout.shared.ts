import type { BaseLayoutProps } from 'fumadocs-ui/layouts/shared';
import { DOCS_BASE_URL, REPOSITORY_URL, SITE_NAME } from '@/constants';

export const baseOptions = (): BaseLayoutProps => ({
  nav: { title: SITE_NAME, url: DOCS_BASE_URL },
  githubUrl: REPOSITORY_URL,
});
