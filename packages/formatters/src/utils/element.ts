import type { IIssueElement } from '@uiaudit/core';
import { STYLISH_MAX_CLASSES } from '../constants/index';

const stripControlCharacters = (text: string): string => text.replace(/\p{Cc}/gu, '');

export const elementLabel = (element: IIssueElement): string => {
  const id = element.id ? `#${element.id}` : '';
  const classes = element.classes.slice(0, STYLISH_MAX_CLASSES).map((name) => `.${name}`);
  const tag = `<${element.tag}${id}${classes.join('')}>`;

  return stripControlCharacters(element.text ? `${tag} "${element.text}"` : tag);
};
