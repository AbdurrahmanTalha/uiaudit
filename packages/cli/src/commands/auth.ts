import { relative } from 'node:path';
import type { IAuthCheckResult } from '@uiaudit/capture';
import { authCheck, authExport, authLogin, authLogout } from '@uiaudit/capture';
import type { IUiauditConfig } from '@uiaudit/core';
import type { Command } from 'commander';
import { EXIT_LINT_FAILURE, MINUTE_MS } from '../constants/index';
import { addConfigOption } from '../program/lint-options';
import { resolveRunConfig } from '../runtime/index';
import type { ICommandEnv } from '../types/index';
import { CliUsageError, parseWith } from '../utils/index';
import { profileNameSchema } from '../validators/index';

const loadAuthConfig = async (env: ICommandEnv, configPath: string | undefined): Promise<IUiauditConfig> => {
  const { config } = await resolveRunConfig(env.io.cwd, configPath);

  if (!config.auth || Object.keys(config.auth.profiles).length === 0) {
    throw new CliUsageError('No auth profiles configured. Add `auth.profiles` to your uiaudit config.');
  }

  return config;
};

const profileArg = (value: string): string => parseWith(profileNameSchema, value, 'profile name');

const profilesToCheck = (config: IUiauditConfig, profile: string | undefined): string[] =>
  profile ? [profileArg(profile)] : Object.keys(config.auth?.profiles ?? {});

const expiryNote = (check: IAuthCheckResult): string => {
  if (check.expiresInMs === null) {
    return '';
  }

  return check.expiresInMs > 0
    ? ` Refresh due in ${Math.round(check.expiresInMs / MINUTE_MS)} min.`
    : ' Past maxAge: it will be refreshed.';
};

const registerLogin = (auth: Command, env: ICommandEnv): void => {
  addConfigOption(auth.command('login <profile>').description('log in by hand in a visible browser; saves the session'))
    .option('--timeout <ms>', 'how long to wait for the login', Number)
    .action(async (profile: string, flags: { config?: string; timeout?: number }) => {
      const config = await loadAuthConfig(env, flags.config);

      const result = await authLogin(
        profileArg(profile),
        config,
        env.io.cwd,
        flags.timeout ? { timeoutMs: flags.timeout } : {},
      );

      env.logger.info(`Saved session for '${result.profile}' to ${relative(env.io.cwd, result.path)}`);
    });
};

const registerCheck = (auth: Command, env: ICommandEnv): void => {
  addConfigOption(auth.command('check [profile]').description('verify saved sessions still work')).action(
    async (profile: string | undefined, flags: { config?: string }) => {
      const config = await loadAuthConfig(env, flags.config);

      for (const name of profilesToCheck(config, profile)) {
        const check = await authCheck(name, config, env.io.cwd);

        if (check.ok) {
          env.logger.info(`${check.message}${expiryNote(check)}`);
        } else {
          env.logger.error(check.message);
          env.setExitCode(EXIT_LINT_FAILURE);
        }
      }
    },
  );
};

const registerExport = (auth: Command, env: ICommandEnv): void => {
  addConfigOption(
    auth.command('export <profile>').description('print the session as base64, to store as a CI secret'),
  ).action(async (profile: string, flags: { config?: string }) => {
    const config = await loadAuthConfig(env, flags.config);

    env.io.stdout(`${await authExport(profileArg(profile), config, env.io.cwd)}\n`);
  });
};

const registerLogout = (auth: Command, env: ICommandEnv): void => {
  addConfigOption(auth.command('logout <profile>').description('delete the saved session')).action(
    async (profile: string, flags: { config?: string }) => {
      const config = await loadAuthConfig(env, flags.config);
      const removed = await authLogout(profileArg(profile), config, env.io.cwd);

      env.logger.info(removed ? `Deleted the saved session for '${profile}'.` : `No saved session for '${profile}'.`);
    },
  );
};

export const registerAuthCommand = (program: Command, env: ICommandEnv): void => {
  const auth = program.command('auth').description('manage logged-in sessions for auth profiles');

  registerLogin(auth, env);
  registerCheck(auth, env);
  registerExport(auth, env);
  registerLogout(auth, env);
};
