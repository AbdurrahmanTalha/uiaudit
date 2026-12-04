import type { IUiauditConfig } from './config.types.js';

export interface ILoadedConfig {
  config: IUiauditConfig;
  path: string | null;
}
