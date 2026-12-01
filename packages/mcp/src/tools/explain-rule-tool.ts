import { explainRule } from '@uiaudit/cli';
import type { IMcpServerOptions, IToolResult } from '../types/index.js';
import { explainRuleInputSchema } from '../validators/index.js';
import { guarded, jsonResult } from '../utils/index.js';

export const handleExplainRule = (rawInput: unknown, options: IMcpServerOptions): Promise<IToolResult> =>
  guarded(async () => {
    const input = explainRuleInputSchema.parse(rawInput);
    const description = await explainRule(input.rule, { cwd: options.cwd, ...(options.configPath ? { configPath: options.configPath } : {}) });
    return jsonResult(description);
  });
