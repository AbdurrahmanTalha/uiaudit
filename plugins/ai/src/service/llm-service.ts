import type { z } from 'zod';
import { stableHash } from '@uiaudit/core';
import type { IAuditSession, IFlowRun, ILlmStructuredOptions, ILlmStructuredResult, IPageSnapshot, TProductContext } from '@uiaudit/core';
import { DEFAULT_MAX_TOKENS, DEFAULT_RUNS, RESPONSE_CACHE_VERSION, RUN_TEMPERATURE } from '../constants/index.js';
import type {
  IAiLlmService,
  ICachedStructured,
  ILlmProvider,
  ILlmRequest,
  ILlmServiceOptions,
  IPromptPlan,
  IResponseCache,
  IRunOutcome,
  TAgreementKeysFn,
} from '../types/index.js';
import { agreementThresholdFor, summarizeAgreement, uniqueKeys, wholeValueKeys } from './agreement.js';
import { groundValue, sessionIdLookup } from './grounding.js';
import { parseJsonText, stableStringify, toJsonSchema } from './json-output.js';
import { buildPrompt, buildSystemParts } from './prompt-builder.js';
import { pruneDisagreed } from './prune-disagreed.js';
import { createResponseCache } from './response-cache.js';

interface IRunJob {
  schema: z.ZodTypeAny;
  plan: IPromptPlan;
  jsonSchema: Record<string, unknown>;
  keysOf: TAgreementKeysFn;
  session: IAuditSession | null;
}

const pagesFor = (session: IAuditSession | null, pageIds: string[] | undefined): IPageSnapshot[] =>
  (pageIds ?? []).flatMap((pageId) => {
    const snapshot = session?.page(pageId);
    return snapshot ? [snapshot] : [];
  });

const flowFor = (session: IAuditSession | null, name: string | undefined): IFlowRun | null =>
  name === undefined ? null : (session?.flows.find((flow) => flow.name === name) ?? null);

const errorMessage = (error: unknown): string => (error instanceof Error ? error.message : String(error));

export const createLlmService = (provider: ILlmProvider, options: ILlmServiceOptions = {}): IAiLlmService => {
  const cache: IResponseCache = createResponseCache(options.cacheDir);
  const readSession = (): IAuditSession | null => options.session?.() ?? null;
  const cwd = (): string => options.cwd ?? process.cwd();
  const contextOf = (session: IAuditSession | null): TProductContext | null => session?.context ?? options.context ?? null;
  const runsFor = (requested: number | undefined): number => Math.max(1, requested ?? options.runs ?? DEFAULT_RUNS);

  const request = (plan: IPromptPlan, run: number, jsonSchema?: Record<string, unknown>): ILlmRequest => ({
    system: plan.system,
    user: plan.user,
    temperature: RUN_TEMPERATURE,
    maxTokens: options.maxTokens ?? DEFAULT_MAX_TOKENS,
    run,
    ...(jsonSchema ? { jsonSchema } : {}),
  });

  const runOnce = async (job: IRunJob, run: number): Promise<IRunOutcome | null> => {
    const response = await provider.send(request(job.plan, run, job.jsonSchema));
    const parsed = job.schema.safeParse(parseJsonText(response.text));
    if (!parsed.success) return null;
    const grounded = groundValue(parsed.data, job.session ? sessionIdLookup(job.session) : null);
    const regrounded = job.schema.safeParse(grounded.value);
    if (!regrounded.success) return null;
    return { value: regrounded.data, dropped: grounded.dropped, keys: uniqueKeys(job.keysOf, regrounded.data) };
  };

  const runAll = async (job: IRunJob, runs: number): Promise<IRunOutcome[]> => {
    const errors: string[] = [];
    const settled = await Promise.all(
      Array.from({ length: runs }, (_, run) =>
        runOnce(job, run).catch((error: unknown) => {
          errors.push(errorMessage(error));
          return null;
        }),
      ),
    );
    const outcomes = settled.filter((outcome): outcome is IRunOutcome => outcome !== null);
    if (outcomes.length === 0) {
      throw new Error(`The LLM returned no valid output in ${runs} runs.${errors.length > 0 ? ` ${errors[0]}` : ''}`);
    }
    return outcomes;
  };

  const settle = (job: IRunJob, outcomes: IRunOutcome[], runs: number, prune: boolean): ICachedStructured => {
    const summary = summarizeAgreement(outcomes, runs);
    const pruned = prune ? pruneDisagreed(summary.best.value, job.keysOf, summary.agreed) : summary.best.value;
    const checked = job.schema.safeParse(pruned);
    return { value: checked.success ? checked.data : summary.best.value, agreement: summary.agreement, droppedUngrounded: summary.best.dropped };
  };

  const service: IAiLlmService = {
    provider: provider.name,
    model: provider.model,
    agreementThreshold: agreementThresholdFor(runsFor(undefined)),
    forSession: (session) => createLlmService(provider, { ...options, session: () => session }),

    async structured<S extends z.ZodTypeAny>(schema: S, opts: ILlmStructuredOptions): Promise<ILlmStructuredResult<z.infer<S>>> {
      const session = readSession();
      const jsonSchema = toJsonSchema(schema);
      const plan = buildPrompt({
        prompt: opts.prompt,
        session,
        context: contextOf(session),
        cwd: cwd(),
        pages: pagesFor(session, opts.pages),
        flow: flowFor(session, opts.flow),
        excerpts: opts.excerpts ?? [],
        jsonSchema,
      });
      const runs = runsFor(opts.runs);
      const key = stableHash(
        JSON.stringify([RESPONSE_CACHE_VERSION, plan.fingerprint, provider.name, provider.model, stableStringify(jsonSchema), runs, opts.cacheKey ?? null]),
      );
      const cached = await cache.read(key);
      if (cached) return { value: schema.parse(cached.value), agreement: cached.agreement, cached: true, droppedUngrounded: cached.droppedUngrounded };
      const job: IRunJob = { schema, plan, jsonSchema, keysOf: opts.agreementKeys ?? wholeValueKeys, session };
      const settled = settle(job, await runAll(job, runs), runs, opts.agreementKeys !== undefined);
      await cache.write(key, settled);
      return { value: settled.value as z.infer<S>, agreement: settled.agreement, cached: false, droppedUngrounded: settled.droppedUngrounded };
    },

    async complete(prompt: string, opts?: { cacheKey?: string }): Promise<string> {
      const plan: IPromptPlan = { system: buildSystemParts(contextOf(readSession()), cwd()), user: [{ kind: 'text', text: prompt }], fingerprint: '' };
      const key = stableHash(JSON.stringify([RESPONSE_CACHE_VERSION, 'complete', plan.system, prompt, provider.name, provider.model, opts?.cacheKey ?? null]));
      const cached = await cache.read(key);
      if (cached && typeof cached.value === 'string') return cached.value;
      const response = await provider.send(request(plan, 0));
      await cache.write(key, { value: response.text, agreement: {}, droppedUngrounded: 0 });
      return response.text;
    },
  };
  return service;
};

export const isAiLlmService = (llm: unknown): llm is IAiLlmService =>
  llm !== null && typeof llm === 'object' && typeof (llm as Partial<IAiLlmService>).forSession === 'function';
