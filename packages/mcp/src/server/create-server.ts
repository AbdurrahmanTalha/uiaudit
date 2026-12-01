import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import {
  EXPLAIN_RULE_TOOL_DESCRIPTION,
  EXPLAIN_RULE_TOOL_NAME,
  LINT_TOOL_DESCRIPTION,
  LINT_TOOL_NAME,
  LIST_RULES_TOOL_DESCRIPTION,
  LIST_RULES_TOOL_NAME,
  MCP_SERVER_NAME,
  MCP_SERVER_VERSION,
} from '../constants/index.js';
import { handleExplainRule, handleLint, handleListRules } from '../tools/index.js';
import type { IMcpServerOptions } from '../types/index.js';
import { explainRuleInputSchema, lintToolInputSchema, listRulesInputSchema } from '../validators/index.js';

export const createMcpServer = (options: IMcpServerOptions): McpServer => {
  const server = new McpServer({ name: MCP_SERVER_NAME, version: MCP_SERVER_VERSION });
  server.registerTool(
    LINT_TOOL_NAME,
    { description: LINT_TOOL_DESCRIPTION, inputSchema: lintToolInputSchema.shape },
    (input) => handleLint(input, options),
  );
  server.registerTool(
    EXPLAIN_RULE_TOOL_NAME,
    { description: EXPLAIN_RULE_TOOL_DESCRIPTION, inputSchema: explainRuleInputSchema.shape },
    (input) => handleExplainRule(input, options),
  );
  server.registerTool(
    LIST_RULES_TOOL_NAME,
    { description: LIST_RULES_TOOL_DESCRIPTION, inputSchema: listRulesInputSchema.shape },
    (input) => handleListRules(input, options),
  );
  return server;
};
