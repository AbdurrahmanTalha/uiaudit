import type { Browser, Page } from 'playwright';
import type { IStaticServer } from '../../src/index.js';

export interface IFixtureHarness {
  browser: Browser;
  server: IStaticServer;
  open(name: string): Promise<Page>;
  close(): Promise<void>;
}

export interface IAuthTestServer {
  url: string;
  revokeAll(): void;
  close(): Promise<void>;
}
