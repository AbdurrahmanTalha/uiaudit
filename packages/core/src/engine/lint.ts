import { resolve } from 'node:path';
import { applyBaseline, loadBaseline } from '../baseline/index';
import { loadContext } from '../config/index';
import {
  AUTH_EXPIRED_RULE_ID,
  CAPTURE_NOTICE_PREFIX,
  CORE_PLUGIN_NAME,
  CORE_VERSION,
  EXIT_RUN_FAILURE,
} from '../constants/index';
import { createSession } from '../session/index';
import { coreSourcesPlugin, pageDefsOf } from '../sources/index';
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
import { resolveRulesFromRegistry } from './resolve-rules';
import { buildLintResult } from './result';
import { obtainSnapshots } from './snapshots';
import { sortIssues } from './sort-issues';
import { runRuleInstances } from './traversal';

const includeCorePlugin = (plugins: readonly IPluginDefinition[]): IPluginDefinition[] =>
  plugins.some((plugin) => plugin.name === CORE_PLUGIN_NAME) ? [...plugins] : [coreSourcesPlugin, ...plugins];

const logNotices = (options: ILintOptions, notices: string[]): void => {
  for (const notice of notices) {
    options.logger?.warn({ notice: true }, notice);
  }
};

const loadProductContext = async (options: ILintOptions): Promise<TProductContext | null> => {
  if (options.context !== undefined) {
    return options.context;
  }

  return options.config.context ? loadContext(options.config.context, options.cwd) : null;
};

const prepareLintRun = async (options: ILintOptions): Promise<IPreparedRun> => {
  const startedAt = Date.now();
  const registry = buildPluginRegistry(includeCorePlugin(options.config.plugins ?? []));

  const context = await loadProductContext(options);

  const ruleSet = resolveRulesFromRegistry(options.config, registry, {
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

const hasCapturedInteractionStates = (pages: IPageSnapshot[]): boolean =>
  pages.some((page) => page.nodes.some((node) => node.states !== undefined && Object.keys(node.states).length > 0));

const createRuleActivityCheck =
  (instances: IRuleInstance[]) =>
  (pattern: string, page: IPageSnapshot): boolean =>
    instances.some((instance) => ruleMatchesPattern(pattern, instance.ruleId) && isInstanceActiveOn(instance, page));

const runRulesOnCapture = async (
  prepared: IPreparedRun,
  capture: ICaptureResult,
  options: ILintOptions,
): Promise<IRuleExecution> => {
  const { ruleSet, plugins, context } = prepared;
  const session = createSession(capture.pages, capture.flows, context, pageDefsOf(options.config));
  const available = collectAnalyzers(plugins);

  const runnable = filterRunnableRules(ruleSet.rules, {
    context: context !== null,
    flows: capture.flows.length > 0,
    states: hasCapturedInteractionStates(capture.pages),
    analyzers: new Set(available.keys()),
  });

  const ordered = orderAnalyzers(analyzersUsedBy(runnable.rules), available);
  const config = options.config;

  const analyses = await runAnalyzers(session, ordered, {
    ...(config.cacheDir ? { cacheDir: resolve(options.cwd, config.cacheDir) } : {}),
    ...(config.settings ? { settings: config.settings } : {}),
  });

  const instances = createRuleInstances(runnable.rules);
  const coreRules = createCoreRuleIssuer(runnable.rules);
  const sink = createIssueSink();

  await runRuleInstances(instances, { session, analyses, sink, coreRules });

  return { session, instances, issues: sink.issues(), coreRules, notices: runnable.notices };
};

const loadBaselineFingerprints = async (options: ILintOptions): Promise<Set<string>> => {
  if (options.baselinePath === false) {
    return new Set();
  }

  const path = options.baselinePath ?? options.config.baseline;

  return path ? loadBaseline(resolve(options.cwd, path)) : new Set();
};

const captureErrorNotices = (errors: ICaptureError[]): string[] =>
  errors.map(
    (error) => `${CAPTURE_NOTICE_PREFIX}${error.code}${error.target ? ` for ${error.target}` : ''}: ${error.message}`,
  );

const buildAuthExpiredRun = (prepared: IPreparedRun, errors: ICaptureError[]): IEngineRun => {
  const session = createSession([], [], prepared.context);
  const instances = createRuleInstances(prepared.ruleSet.rules);
  const coreRules = createCoreRuleIssuer(prepared.ruleSet.rules);

  const issues = errors
    .filter((error) => error.code === 'auth-expired')
    .map((error) =>
      coreRules.issue(
        AUTH_EXPIRED_RULE_ID,
        { message: error.message, key: error.target ?? error.message, data: { target: error.target ?? null } },
        { session, page: null, flow: null },
      ),
    )
    .filter((issue): issue is IIssue => issue !== null);

  const notices = [...prepared.notices, ...captureErrorNotices(errors)];
  const result = buildLintResult({ ...prepared, notices, issues, session, instances, suppressed: 0, baselined: 0 });

  return { result, exitCode: EXIT_RUN_FAILURE };
};

export const lint = async (options: ILintOptions): Promise<IEngineRun> => {
  const prepared = await prepareLintRun(options);

  logNotices(options, prepared.notices);

  const capture = await obtainSnapshots({
    options,
    plugins: prepared.plugins,
    context: prepared.context,
    enabledRules: prepared.ruleSet.rules,
  });

  if (capture.errors.some((error) => error.code === 'auth-expired')) {
    return buildAuthExpiredRun(prepared, capture.errors);
  }

  options.logger?.info('Running rules');

  const execution = await runRulesOnCapture(prepared, capture, options);

  logNotices(options, execution.notices);

  const suppression = applySuppressions({
    issues: execution.issues,
    pages: [
      ...execution.session.pages,
      ...execution.session.flows.flatMap((flow) => flow.steps.map((step) => step.snapshot)),
    ],
    ignore: options.config.ignore ?? [],
    coreRules: execution.coreRules,
    isRuleActiveOn: createRuleActivityCheck(execution.instances),
    session: execution.session,
  });

  const baseline = applyBaseline([...suppression.kept, ...suppression.unused], await loadBaselineFingerprints(options));
  const issues = sortIssues(baseline.kept, execution.session.pageIds());
  const notices = [...prepared.notices, ...execution.notices, ...captureErrorNotices(capture.errors)];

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

  const exitCode = capture.errors.length > 0 ? EXIT_RUN_FAILURE : computeExitCode(issues, options.config.maxWarnings);

  return { result, exitCode };
};
