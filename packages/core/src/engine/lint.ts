import { resolve } from 'node:path';
import { applyBaseline, loadBaseline } from '../baseline/index';
import { loadContext } from '../config/index';
import { AUTH_EXPIRED_RULE_ID, CORE_PLUGIN_NAME, CORE_VERSION, DEFAULT_AI_SEVERITY_CEILING } from '../constants/index';
import { createSession } from '../session/index';
import { coreSourcesPlugin } from '../sources/index';
import { applySuppressions } from '../suppressions/index';
import type {
  ICaptureError,
  ICaptureResult,
  IEngineRun,
  IIssue,
  ILintOptions,
  IPageSnapshot,
  IPluginDefinition,
  IPreparedRun,
  IRuleExecution,
  IRuleInstance,
  TProductContext,
} from '../types/index';
import { ruleMatchesPattern } from '../utils/index';
import { analyzersUsedBy, collectAnalyzers, orderAnalyzers, runAnalyzers } from './analyzers';
import { createCoreRuleIssuer } from './core-rules';
import { computeExitCode } from './exit-code';
import { createRuleInstances, isInstanceActiveOn } from './instances';
import { createIssueSink } from './issue-sink';
import { buildPluginRegistry } from './plugin-registry';
import { filterRunnableRules } from './requirements';
import { resolveRegistryRules } from './resolve-rules';
import { buildLintResult } from './result';
import { obtainSnapshots } from './snapshots';
import { sortIssues } from './sort-issues';
import { runRuleInstances } from './traversal';

const withCorePlugin = (plugins: readonly IPluginDefinition[]): IPluginDefinition[] =>
  plugins.some((plugin) => plugin.name === CORE_PLUGIN_NAME) ? [...plugins] : [coreSourcesPlugin, ...plugins];

const resolveContextFor = async (options: ILintOptions): Promise<TProductContext | null> => {
  if (options.context !== undefined) {
    return options.context;
  }
  return options.config.context ? loadContext(options.config.context, options.cwd) : null;
};

const prepareRun = async (options: ILintOptions): Promise<IPreparedRun> => {
  const startedAt = Date.now();
  const registry = buildPluginRegistry(withCorePlugin(options.config.plugins ?? []));
  const context = await resolveContextFor(options);
  const ruleSet = resolveRegistryRules(options.config, registry, {
    ...(options.ai !== undefined ? { ai: options.ai } : {}),
    ...(options.onlyRules ? { onlyRules: options.onlyRules } : {}),
    ...(options.onlyPlugins ? { onlyPlugins: options.onlyPlugins } : {}),
  });
  return {
    plugins: registry.plugins,
    context,
    ruleSet,
    notices: [...ruleSet.notices],
    startedAt,
    version: options.version ?? CORE_VERSION,
  };
};

const hasInteractionStates = (pages: IPageSnapshot[]): boolean =>
  pages.some((page) => page.nodes.some((node) => node.states !== undefined && Object.keys(node.states).length > 0));

const isRuleActiveOn =
  (instances: IRuleInstance[]) =>
  (pattern: string, page: IPageSnapshot): boolean =>
    instances.some((instance) => ruleMatchesPattern(pattern, instance.ruleId) && isInstanceActiveOn(instance, page));

const executeRules = async (
  prepared: IPreparedRun,
  capture: ICaptureResult,
  options: ILintOptions,
): Promise<IRuleExecution> => {
  const { ruleSet, plugins, context } = prepared;
  const session = createSession(capture.pages, capture.flows, context);
  const available = collectAnalyzers(plugins);
  const runnable = filterRunnableRules(ruleSet.rules, {
    context: context !== null,
    flows: capture.flows.length > 0,
    states: hasInteractionStates(capture.pages),
    llm: ruleSet.aiEnabled && ruleSet.llm !== undefined,
    analyzers: new Set(available.keys()),
  });
  const ordered = orderAnalyzers(analyzersUsedBy(runnable.rules), available);
  const config = options.config;
  const analyses = await runAnalyzers(session, ordered, ruleSet.aiEnabled ? ruleSet.llm : undefined, {
    ...(config.cacheDir ? { cacheDir: resolve(options.cwd, config.cacheDir) } : {}),
    ...(config.settings ? { settings: config.settings } : {}),
  });
  const instances = createRuleInstances(runnable.rules, config.ai?.severityCeiling ?? DEFAULT_AI_SEVERITY_CEILING);
  const coreRules = createCoreRuleIssuer(runnable.rules);
  const sink = createIssueSink();
  const llm = ruleSet.aiEnabled ? ruleSet.llm : undefined;
  await runRuleInstances(instances, { session, analyses, sink, coreRules, ...(llm ? { llm } : {}) });
  return { session, instances, issues: sink.issues(), coreRules, notices: runnable.notices };
};

const baselineFor = async (options: ILintOptions): Promise<Set<string>> => {
  if (options.baselinePath === false) {
    return new Set();
  }
  const path = options.baselinePath ?? options.config.baseline;
  return path ? loadBaseline(resolve(options.cwd, path)) : new Set();
};

const captureNotices = (errors: ICaptureError[]): string[] =>
  errors
    .filter((error) => error.code !== 'auth-expired')
    .map((error) => `Capture ${error.code}${error.target ? ` for ${error.target}` : ''}: ${error.message}`);

const authExpiredRun = (prepared: IPreparedRun, errors: ICaptureError[]): IEngineRun => {
  const session = createSession([], [], prepared.context);
  const instances = createRuleInstances(prepared.ruleSet.rules, DEFAULT_AI_SEVERITY_CEILING);
  const coreRules = createCoreRuleIssuer(prepared.ruleSet.rules);
  const issues = errors
    .map((error) =>
      coreRules.issue(
        AUTH_EXPIRED_RULE_ID,
        { message: error.message, key: error.target ?? error.message, data: { target: error.target ?? null } },
        { session, page: null, flow: null },
      ),
    )
    .filter((issue): issue is IIssue => issue !== null);
  const result = buildLintResult({ ...prepared, issues, session, instances, suppressed: 0, baselined: 0 });
  return { result, exitCode: 2 };
};

export const lint = async (options: ILintOptions): Promise<IEngineRun> => {
  const prepared = await prepareRun(options);
  const capture = await obtainSnapshots({
    options,
    plugins: prepared.plugins,
    context: prepared.context,
    enabledRules: prepared.ruleSet.rules,
  });
  const authErrors = capture.errors.filter((error) => error.code === 'auth-expired');
  if (authErrors.length > 0) {
    return authExpiredRun(prepared, authErrors);
  }
  const execution = await executeRules(prepared, capture, options);
  const suppression = applySuppressions({
    issues: execution.issues,
    pages: [
      ...execution.session.pages,
      ...execution.session.flows.flatMap((flow) => flow.steps.map((step) => step.snapshot)),
    ],
    ignore: options.config.ignore ?? [],
    coreRules: execution.coreRules,
    isRuleActiveOn: isRuleActiveOn(execution.instances),
    session: execution.session,
  });
  const baseline = applyBaseline([...suppression.kept, ...suppression.unused], await baselineFor(options));
  const issues = sortIssues(baseline.kept, execution.session.pageIds());
  const notices = [...prepared.notices, ...execution.notices, ...captureNotices(capture.errors)];
  for (const notice of notices) {
    options.log?.(notice);
  }
  const result = buildLintResult({
    issues,
    session: execution.session,
    instances: execution.instances,
    notices,
    suppressed: suppression.suppressed,
    baselined: baseline.baselined,
    startedAt: prepared.startedAt,
    version: prepared.version,
  });
  return { result, exitCode: computeExitCode(issues, options.config.maxWarnings) };
};
