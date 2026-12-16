import type { IPageSnapshot, IUINode } from '@uiaudit/core';
import { PRIMARY_ACTION_ROLES, TRANSPARENT_BACKGROUND_PATTERN } from '../constants/index';
import type { IPageDraft } from '../types/index';
import { projectRelative } from '../utils/index';

const area = (node: IUINode): number => node.box.w * node.box.h;

const isActionCandidate = (node: IUINode): boolean =>
  node.interactive && node.role !== null && PRIMARY_ACTION_ROLES.includes(node.role) && node.text.trim().length > 0;

const hasFilledBackground = (node: IUINode): boolean =>
  node.styles.background !== '' && !TRANSPARENT_BACKGROUND_PATTERN.test(node.styles.background);

const actionScore = (node: IUINode): number =>
  area(node) * (node.role === 'button' ? 2 : 1) * (hasFilledBackground(node) ? 2 : 1);

export const guessPrimaryAction = (snapshot: IPageSnapshot): string | undefined => {
  const candidates = snapshot.nodes.filter(isActionCandidate);

  const best = candidates.reduce<IUINode | undefined>(
    (winner, node) => (winner === undefined || actionScore(node) > actionScore(winner) ? node : winner),
    undefined,
  );

  return best?.text.trim();
};

const relativeUrl = (snapshot: IPageSnapshot, baseUrl: string | undefined, cwd: string): string => {
  if (snapshot.file) {
    return projectRelative(cwd, snapshot.file);
  }

  if (baseUrl && snapshot.url.startsWith(baseUrl)) {
    return snapshot.url.slice(baseUrl.length) || '/';
  }

  return snapshot.url;
};

export const draftPages = (
  snapshots: readonly IPageSnapshot[],
  baseUrl: string | undefined,
  cwd: string,
): IPageDraft[] => {
  const seen = new Set<string>();

  return snapshots.flatMap((snapshot) => {
    if (seen.has(snapshot.pageId)) {
      return [];
    }

    seen.add(snapshot.pageId);

    const primaryAction = guessPrimaryAction(snapshot);
    const draft: IPageDraft = { id: snapshot.pageId, url: relativeUrl(snapshot, baseUrl, cwd), title: snapshot.title };

    return [primaryAction ? { ...draft, primaryAction } : draft];
  });
};
