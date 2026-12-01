import { defineFormatter } from '@uiaudit/core';

export const json = defineFormatter({
  id: 'json',
  format: (result) => JSON.stringify(result, null, 2),
});
