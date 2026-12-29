import { dirname, relative, resolve, sep } from 'node:path';
import { LOCAL_ROOT_SEGMENT } from '@uiaudit/core';
import type { IStaticServer } from '../types/index';
import { hasDotSegment, isInside } from '../utils/index';
import { startStaticServer } from './static-server';

export class StaticServerRegistry {
  private readonly servers = new Map<string, Promise<IStaticServer>>();

  async urlForFile(filePath: string, cwd: string): Promise<string> {
    const absolute = resolve(filePath);
    const directory = dirname(absolute);
    const base = resolve(cwd);
    const servable = isInside(base, directory) && !hasDotSegment(relative(base, directory));
    const root = servable ? base : directory;
    const server = await this.serverFor(root, directory);
    const prefix = root === directory ? [] : [LOCAL_ROOT_SEGMENT];
    const path = [...prefix, ...relative(root, absolute).split(sep).map(encodeURIComponent)].join('/');

    return `${server.url}/${path}`;
  }

  async closeAll(): Promise<void> {
    const servers = await Promise.all(this.servers.values());

    this.servers.clear();
    await Promise.all(servers.map((server) => server.close()));
  }

  private serverFor(root: string, pageFolder: string): Promise<IStaticServer> {
    const key = JSON.stringify([root, pageFolder]);
    const existing = this.servers.get(key);

    if (existing) {
      return existing;
    }

    const started = startStaticServer(root, pageFolder);

    this.servers.set(key, started);

    return started;
  }
}
