import type { IToolResult } from '../types/index.js';

export const jsonResult = (value: unknown): IToolResult => ({ content: [{ type: 'text', text: JSON.stringify(value, null, 2) }] });

export const errorResult = (error: unknown): IToolResult => ({
  content: [{ type: 'text', text: error instanceof Error ? error.message : String(error) }],
  isError: true,
});

export const guarded = async (work: () => Promise<IToolResult>): Promise<IToolResult> => {
  try {
    return await work();
  } catch (error) {
    return errorResult(error);
  }
};
