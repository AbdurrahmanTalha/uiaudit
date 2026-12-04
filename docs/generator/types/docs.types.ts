import type { IRuleDescription } from '@uiaudit/cli';

export interface IRuleDocPage {
  relativePath: string;
  markdown: string;
  rule: IRuleDescription;
}

export interface IGeneratedDocs {
  pages: IRuleDocPage[];
  index: string;
}
