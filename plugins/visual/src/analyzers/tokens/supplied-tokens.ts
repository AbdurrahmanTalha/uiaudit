import { readFile } from 'node:fs/promises';
import { isAbsolute, resolve } from 'node:path';
import type { IAuditSession } from '@uiaudit/core';
import { STYLES_EXTRACTOR_ID } from '../../constants/index';
import type { IDtcgGroup, INamedToken, IStylesExtract, ISuppliedTokens, TTokensSettings } from '../../types/index';
import { allSnapshots } from '../../utils/index';
import { parseDtcgTokens } from './dtcg-tokens';
import { classifyNamedValue } from './token-classification';

const readDtcgFile = async (file: string, cwd: string | undefined): Promise<IDtcgGroup> => {
  const path = isAbsolute(file) ? file : resolve(cwd ?? process.cwd(), file);

  return JSON.parse(await readFile(path, 'utf8')) as IDtcgGroup;
};

const rootVariablesOf = (session: IAuditSession): Record<string, string> => {
  const merged: Record<string, string> = {};

  for (const snapshot of allSnapshots(session)) {
    const styles = snapshot.ext[STYLES_EXTRACTOR_ID] as IStylesExtract | undefined;

    Object.assign(merged, styles?.rootVariables ?? {});
  }

  return merged;
};

const tokensFromRootVariables = (variables: Record<string, string>): INamedToken[] =>
  Object.entries(variables).flatMap(([name, value]) => {
    const token = classifyNamedValue(name, value);

    return token ? [token] : [];
  });

export const loadSuppliedTokens = async (
  session: IAuditSession,
  settings: TTokensSettings,
): Promise<ISuppliedTokens> => {
  if (settings.tokens) {
    return { source: 'dtcg', tokens: parseDtcgTokens(settings.tokens) };
  }

  if (settings.file) {
    return { source: 'dtcg', tokens: parseDtcgTokens(await readDtcgFile(settings.file, settings.cwd)) };
  }

  const fromRoot = tokensFromRootVariables(rootVariablesOf(session));

  return fromRoot.length > 0 ? { source: 'root-variables', tokens: fromRoot } : { source: 'none', tokens: [] };
};
