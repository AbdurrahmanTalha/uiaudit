import type { IParsedRuleSetting, IPresetReference, TRuleSetting } from '../types/index';
import { normalizeSeverity } from '../utils/index';

export const parseRuleSetting = (setting: TRuleSetting): IParsedRuleSetting => {
  if (!Array.isArray(setting)) {
    return { level: normalizeSeverity(setting) };
  }

  const [level, options] = setting;

  return options === undefined ? { level: normalizeSeverity(level) } : { level: normalizeSeverity(level), options };
};

export const mergeRuleSetting = (
  previous: IParsedRuleSetting | undefined,
  next: IParsedRuleSetting,
): IParsedRuleSetting => {
  const options = next.options ?? previous?.options;

  return options === undefined ? { level: next.level } : { level: next.level, options };
};

export const presetKey = (pluginName: string, presetName: string): string => `${pluginName}/${presetName}`;

export const splitPresetKey = (key: string): IPresetReference => {
  const slash = key.lastIndexOf('/');

  if (slash <= 0) {
    return { pluginName: key, presetName: 'recommended' };
  }

  return { pluginName: key.slice(0, slash), presetName: key.slice(slash + 1) };
};

export const rulePrefix = (ruleId: string): string => ruleId.split('/')[0] ?? '';
