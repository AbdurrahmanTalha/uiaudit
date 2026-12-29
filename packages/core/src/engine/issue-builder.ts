import type {
  IIssue,
  IIssueBuildEnv,
  IIssueIdentity,
  IIssueInput,
  IIssueLocation,
  IPageSnapshot,
  ITextUnit,
  IUINode,
} from '../types/index';
import { describeNode } from './describe-node';
import { fingerprintIssue } from './fingerprint';
import { findNode, findText, pageNodeIndex } from './snapshot-lookup';

const unique = <T>(values: T[]): T[] => [...new Set(values)];

const isDefined = <T>(value: T | undefined): value is T => value !== undefined;

const resolveTexts = (env: IIssueBuildEnv, ids: string[]): ITextUnit[] =>
  ids.map((id) => findText(env.session, env.page, id)).filter(isDefined);

const resolveNodes = (env: IIssueBuildEnv, nodeIds: string[], texts: ITextUnit[]): IUINode[] =>
  unique([...nodeIds, ...texts.map((text) => text.nodeId)])
    .map((id) => findNode(env.session, env.page, id))
    .filter(isDefined);

const issuePages = (input: IIssueInput, env: IIssueBuildEnv, nodes: IUINode[], texts: ITextUnit[]): string[] => {
  if (input.pageIds && input.pageIds.length > 0) {
    return unique(input.pageIds);
  }

  const fromAnchors = unique([...nodes.map((node) => node.pageId), ...texts.map((text) => text.pageId)]);

  if (fromAnchors.length > 0) {
    return fromAnchors;
  }

  return env.page ? [env.page.pageId] : [];
};

export const primarySnapshot = (env: IIssueBuildEnv, pages: string[]): IPageSnapshot | null => {
  if (env.page && (pages.length === 0 || pages.includes(env.page.pageId))) {
    return env.page;
  }

  const firstPage = pages[0];

  if (firstPage === undefined) {
    return null;
  }

  const flowStep = env.flow?.steps.find((step) => step.pageId === firstPage)?.snapshot;

  return env.session.page(firstPage) ?? flowStep ?? null;
};

const pageOfNode = (env: IIssueBuildEnv, node: IUINode): IPageSnapshot | null =>
  env.page && pageNodeIndex(env.page).has(node.id) ? env.page : (env.session.page(node.pageId) ?? null);

const buildLocation = (
  env: IIssueBuildEnv,
  input: IIssueInput,
  pages: string[],
  nodes: IUINode[],
  snapshot: IPageSnapshot | null,
): IIssueLocation => {
  const location: IIssueLocation = {
    pageId: snapshot?.pageId ?? pages[0] ?? null,
    url: snapshot?.url ?? null,
    viewport: snapshot?.viewport.name ?? null,
    pages,
    nodeIds: input.nodeIds ?? [],
    textIds: input.textIds ?? [],
    selectors: nodes.map((node) => node.selector),
    boxes: nodes.map((node) => node.box),
    elements: nodes.map((node) => describeNode(node, pageOfNode(env, node))),
  };

  return snapshot?.file ? { ...location, file: snapshot.file } : location;
};

const anchorTexts = (nodes: IUINode[], texts: ITextUnit[]): string[] =>
  texts.length > 0 ? texts.map((text) => text.text) : nodes.map((node) => node.text);

const optionalFields = (input: IIssueInput, env: IIssueBuildEnv): Partial<IIssue> => {
  const flow = input.flow ?? env.flow?.name;

  return {
    ...(input.fix ? { fix: { kind: 'suggestion', text: input.fix.text } } : {}),
    ...(input.rewrite ? { rewrite: input.rewrite } : {}),
    ...(flow ? { flow } : {}),
    ...(input.data ? { data: input.data } : {}),
  };
};

export const buildIssue = (input: IIssueInput, identity: IIssueIdentity, env: IIssueBuildEnv): IIssue => {
  const texts = resolveTexts(env, input.textIds ?? []);
  const nodes = resolveNodes(env, input.nodeIds ?? [], texts);
  const pages = issuePages(input, env, nodes, texts);
  const snapshot = primarySnapshot(env, pages);

  const fingerprint = fingerprintIssue({
    ruleId: identity.ruleId,
    pages,
    nodePaths: nodes.map((node) => node.path || node.selector),
    texts: anchorTexts(nodes, texts),
    message: input.message,
    ...(input.key !== undefined ? { key: input.key } : {}),
  });

  return {
    ruleId: identity.ruleId,
    category: identity.category,
    severity: identity.severity,
    message: input.message,
    why: input.why ?? identity.why,
    location: buildLocation(env, input, pages, nodes, snapshot),
    fingerprint,
    ...optionalFields(input, env),
  };
};
