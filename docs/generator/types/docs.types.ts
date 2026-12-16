import type { IRuleDescription } from 'uiaudit';

export interface IRuleDocPage {
  relativePath: string;
  markdown: string;
  rule: IRuleDescription;
}

export interface IGeneratedDocs {
  pages: IRuleDocPage[];
  index: string;
}
