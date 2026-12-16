import { listRules } from '@uiaudit/cli';
import type { IMcpServerOptions, IToolResult } from '../types/index';
import { guarded, jsonResult } from '../utils/index';
import { listRulesInputSchema } from '../validators/index';

export const handleListRules = (rawInput: unknown, options: IMcpServerOptions): Promise<IToolResult> =>
  guarded(async () => {
    const input = listRulesInputSchema.parse(rawInput ?? {});

    const rules = await listRules({
      cwd: options.cwd,
      ...(options.configPath ? { configPath: options.configPath } : {}),
    });

    const filtered = rules
      .filter((rule) => !input.plugin || rule.plugin === input.plugin)
      .filter((rule) => !input.enabledOnly || rule.status !== 'off');

    return jsonResult(filtered);
  });
