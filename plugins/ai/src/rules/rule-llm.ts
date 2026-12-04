import type { IAuditSession, ILlmService, IRuleContext } from '@uiaudit/core';
import { isAiLlmService } from '../service/index.js';

export const llmForSession = (llm: ILlmService | undefined, session: IAuditSession): ILlmService | undefined =>
  isAiLlmService(llm) ? llm.forSession(session) : llm;

export const ruleLlm = <O>(ctx: IRuleContext<O>): ILlmService | undefined => llmForSession(ctx.llm, ctx.session);

export const confidenceOf = (agreement: Record<string, number>, key: string): number => agreement[key] ?? 1;

export const onceEach = (): ((id: string) => boolean) => {
  const seen = new Set<string>();
  return (id) => {
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  };
};

export const sortedJoin = (ids: string[]): string => [...ids].sort().join(',');
