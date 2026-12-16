import { TERMINAL_MAX_ITEMS } from '../constants/index';

export const capList = (items: string[]): string[] => {
  const hidden = items.length - TERMINAL_MAX_ITEMS;

  return hidden > 0 ? [...items.slice(0, TERMINAL_MAX_ITEMS), `+${hidden} more`] : items;
};
