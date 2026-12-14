import { AI_RULE_CONCURRENCY, RULE_ERROR_RULE_ID } from '../constants/index';
import type {
  IFlowRun,
  IIssueBuildEnv,
  IIssueInput,
  IPageSnapshot,
  IRuleContext,
  IRuleInstance,
  IRuleRunner,
  ITraversalEnv,
  TVisitorTarget,
} from '../types/index';
import { errorMessage, mildestSeverity, runWithConcurrency } from '../utils/index';
import { governingVariantIndex, isInstanceActiveOn } from './instances';
import { buildIssue, primarySnapshot } from './issue-builder';
import { selectorFiltersMatch } from './selector-keys';
import { compileVisitors } from './visitors';

const buildEnvFor = (runner: IRuleRunner, env: ITraversalEnv): IIssueBuildEnv => ({
  session: env.session,
  page: runner.currentPage,
  flow: runner.currentFlow,
});

const recordCrash = (runner: IRuleRunner, env: ITraversalEnv, error: unknown): void => {
  runner.failed = true;
  const issue = env.coreRules.issue(
    RULE_ERROR_RULE_ID,
    {
      message: `Rule '${runner.instance.ruleId}' crashed: ${errorMessage(error)}`,
      key: runner.instance.ruleId,
      data: { rule: runner.instance.ruleId, stack: error instanceof Error ? (error.stack ?? '') : '' },
    },
    buildEnvFor(runner, env),
  );
  if (issue) {
    env.sink.add(issue);
  }
};

const isGoverningInstance = (runner: IRuleRunner, snapshot: IPageSnapshot | null): boolean =>
  snapshot === null ||
  governingVariantIndex(runner.instance.resolved, snapshot.pageId, snapshot.url) === runner.instance.variantIndex;

const reportFrom = (runner: IRuleRunner, env: ITraversalEnv, input: IIssueInput): void => {
  const { instance } = runner;
  const meta = instance.rule.meta;
  const severity = input.severity ? mildestSeverity(instance.severity, input.severity) : instance.severity;
  const identity = {
    ruleId: instance.ruleId,
    category: meta.category,
    severity,
    why: meta.docs.why,
    source: meta.ai ? ('ai' as const) : ('rule' as const),
  };
  const buildEnv = buildEnvFor(runner, env);
  const issue = buildIssue(input, identity, buildEnv);
  if (isGoverningInstance(runner, primarySnapshot(buildEnv, issue.location.pages))) {
    env.sink.add(issue);
  }
};

const readAnalysis = (env: ITraversalEnv, id: string): unknown => {
  const failure = env.analyses.failures[id];
  if (failure) {
    throw new Error(`Analyzer '${id}' failed: ${failure.message}`);
  }
  if (!(id in env.analyses.results)) {
    throw new Error(`Analyzer '${id}' did not run. Add it to the rule's meta.uses.`);
  }
  return env.analyses.results[id];
};

const ruleContext = (runner: IRuleRunner, env: ITraversalEnv): IRuleContext<unknown> => {
  const { instance } = runner;
  const wantsLlm = instance.rule.meta.ai || instance.rule.meta.requires?.includes('llm');
  return {
    ruleId: instance.ruleId,
    options: instance.options,
    session: env.session,
    context: env.session.context,
    severity: instance.severity,
    analysis: <T>(id: string) => readAnalysis(env, id) as T,
    report: (input) => reportFrom(runner, env, input),
    currentPage: () => runner.currentPage,
    ...(wantsLlm && env.llm ? { llm: env.llm } : {}),
  };
};

export const startRuleRunner = async (instance: IRuleInstance, env: ITraversalEnv): Promise<IRuleRunner> => {
  const runner: IRuleRunner = { instance, entries: [], failed: false, currentPage: null, currentFlow: null };
  try {
    const compiled = compileVisitors(await instance.rule.create(ruleContext(runner, env)));
    runner.entries = compiled.entries;
    if (compiled.siteEnd) {
      runner.siteEnd = compiled.siteEnd;
    }
  } catch (error) {
    recordCrash(runner, env, error);
  }
  return runner;
};

const dispatch = async (
  runner: IRuleRunner,
  env: ITraversalEnv,
  target: TVisitorTarget,
  subject: object,
): Promise<void> => {
  for (const entry of runner.entries) {
    if (runner.failed) {
      return;
    }
    if (entry.target !== target || !selectorFiltersMatch(subject, entry.filters)) {
      continue;
    }
    try {
      await entry.fn(subject);
    } catch (error) {
      recordCrash(runner, env, error);
    }
  }
};

const hasTarget = (runner: IRuleRunner, target: TVisitorTarget): boolean =>
  !runner.failed && runner.entries.some((entry) => entry.target === target);

const visitPage = async (runners: IRuleRunner[], env: ITraversalEnv, page: IPageSnapshot): Promise<void> => {
  const active = runners.filter((runner) => !runner.failed && isInstanceActiveOn(runner.instance, page));
  for (const runner of active) {
    runner.currentPage = page;
  }
  for (const runner of active) {
    await dispatch(runner, env, 'page', page);
  }
  const nodeRunners = active.filter((runner) => hasTarget(runner, 'node'));
  for (const node of page.nodes) {
    for (const runner of nodeRunners) {
      await dispatch(runner, env, 'node', node);
    }
  }
  const textRunners = active.filter((runner) => hasTarget(runner, 'text'));
  for (const text of page.text) {
    for (const runner of textRunners) {
      await dispatch(runner, env, 'text', text);
    }
  }
  for (const runner of active) {
    runner.currentPage = null;
  }
};

const visitFlow = async (runners: IRuleRunner[], env: ITraversalEnv, flow: IFlowRun): Promise<void> => {
  for (const runner of runners.filter((candidate) => hasTarget(candidate, 'flow'))) {
    runner.currentFlow = flow;
    await dispatch(runner, env, 'flow', flow);
    runner.currentFlow = null;
  }
};

const finishSite = async (runners: IRuleRunner[], env: ITraversalEnv): Promise<void> => {
  for (const runner of runners) {
    if (runner.failed || !runner.siteEnd) {
      continue;
    }
    try {
      await runner.siteEnd();
    } catch (error) {
      recordCrash(runner, env, error);
    }
  }
};

export const traverse = async (runners: IRuleRunner[], env: ITraversalEnv): Promise<void> => {
  for (const page of env.session.pages) {
    await visitPage(runners, env, page);
  }
  for (const flow of env.session.flows) {
    await visitFlow(runners, env, flow);
  }
  await finishSite(runners, env);
};

const runAiInstance = async (instance: IRuleInstance, env: ITraversalEnv): Promise<void> => {
  const runner = await startRuleRunner(instance, env);
  if (!runner.failed) {
    await traverse([runner], env);
  }
};

export const runRuleInstances = async (instances: IRuleInstance[], env: ITraversalEnv): Promise<void> => {
  const deterministic = instances.filter((instance) => !instance.rule.meta.ai);
  const runners: IRuleRunner[] = [];
  for (const instance of deterministic) {
    runners.push(await startRuleRunner(instance, env));
  }
  await traverse(
    runners.filter((runner) => !runner.failed),
    env,
  );
  const aiInstances = instances.filter((instance) => instance.rule.meta.ai);
  await runWithConcurrency(aiInstances, AI_RULE_CONCURRENCY, (instance) => runAiInstance(instance, env));
};
