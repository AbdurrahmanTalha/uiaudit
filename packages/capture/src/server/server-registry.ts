import { dirname, isAbsolute, relative, resolve, sep } from 'node:path';
import type { IStaticServer } from '../types/index';
import { startStaticServer } from './static-server';

const isInside = (root: string, path: string): boolean => {
  const fromRoot = relative(root, path);

  return fromRoot !== '..' && !fromRoot.startsWith(`..${sep}`) && !isAbsolute(fromRoot);
};

export class StaticServerRegistry {
  private readonly servers = new Map<string, Promise<IStaticServer>>();

  async urlForFile(filePath: string, cwd: string): Promise<string> {
    const absolute = resolve(filePath);
    const directory = dirname(absolute);
    const root = isInside(resolve(cwd), directory) ? resolve(cwd) : directory;
    const server = await this.serverFor(root, directory);
    const path = relative(root, absolute).split(sep).map(encodeURIComponent).join('/');

    return `${server.url}/${path}`;
  }

  async closeAll(): Promise<void> {
    const servers = await Promise.all(this.servers.values());

    this.servers.clear();
    await Promise.all(servers.map((server) => server.close()));
  }

  private serverFor(root: string, fallback: string): Promise<IStaticServer> {
    const key = JSON.stringify([root, fallback]);
    const existing = this.servers.get(key);

    if (existing) {
      return existing;
    }

    const started = startStaticServer(root, fallback);

    this.servers.set(key, started);

    return started;
  }
}
