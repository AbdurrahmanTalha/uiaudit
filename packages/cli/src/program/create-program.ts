import { Command } from 'commander';
import {
  registerAuditCommand,
  registerAuthCommand,
  registerBaselineCommand,
  registerExplainCommand,
  registerFixCommand,
  registerGlossaryCommand,
  registerInitCommand,
  registerLintCommand,
  registerMcpCommand,
  registerNewCommand,
  registerRulesCommand,
  registerWatchCommand,
} from '../commands/index.js';
import { CLI_DESCRIPTION, CLI_NAME, CLI_VERSION } from '../constants/index.js';
import type { ICommandEnv } from '../types/index.js';

const registerCommands = (program: Command, env: ICommandEnv): void => {
  registerLintCommand(program, env);
  registerExplainCommand(program, env);
  registerRulesCommand(program, env);
  registerFixCommand(program, env);
  registerWatchCommand(program, env);
  registerInitCommand(program, env);
  registerAuthCommand(program, env);
  registerGlossaryCommand(program, env);
  registerBaselineCommand(program, env);
  registerAuditCommand(program, env);
  registerNewCommand(program, env);
  registerMcpCommand(program, env);
};

const applyOutput = (command: Command, env: ICommandEnv): void => {
  command.exitOverride().configureOutput({ writeOut: env.io.stdout, writeErr: env.io.stderr });
  for (const child of command.commands) applyOutput(child, env);
};

export const createProgram = (env: ICommandEnv): Command => {
  const program = new Command(CLI_NAME).description(CLI_DESCRIPTION).version(CLI_VERSION).enablePositionalOptions().showHelpAfterError();
  registerCommands(program, env);
  applyOutput(program, env);
  return program;
};
