import type { IUiauditConfig } from './config.types';

export interface ILoadedConfig {
  config: IUiauditConfig;
  path: string | null;
}
