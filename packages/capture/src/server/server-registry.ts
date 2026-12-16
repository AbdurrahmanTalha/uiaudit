import { basename, dirname, resolve } from 'node:path';
import type { IStaticServer } from '../types/index';
import { startStaticServer } from './static-server';

export class StaticServerRegistry {
  private readonly servers = new Map<string, Promise<IStaticServer>>();

  async urlForFile(filePath: string): Promise<string> {
    const absolute = resolve(filePath);
    const server = await this.serverFor(dirname(absolute));

    return `${server.url}/${encodeURIComponent(basename(absolute))}`;
  }

  async closeAll(): Promise<void> {
    const servers = await Promise.all(this.servers.values());

    this.servers.clear();
    await Promise.all(servers.map((server) => server.close()));
  }

  private serverFor(directory: string): Promise<IStaticServer> {
    const existing = this.servers.get(directory);

    if (existing) {
      return existing;
    }

    const started = startStaticServer(directory);

    this.servers.set(directory, started);

    return started;
  }
}
