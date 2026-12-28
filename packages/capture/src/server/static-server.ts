import { readFile, stat } from 'node:fs/promises';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { extname, join, normalize, resolve } from 'node:path';
import { LOCAL_ROOT_SEGMENT } from '@uiaudit/core';
import { CONTENT_TYPES, DEFAULT_CONTENT_TYPE, STATIC_SERVER_HOST } from '../constants/index';
import type { IStaticServer } from '../types/index';
import { hasDotSegment, isInside } from '../utils/index';

const contentTypeFor = (filePath: string): string =>
  CONTENT_TYPES[extname(filePath).toLowerCase()] ?? DEFAULT_CONTENT_TYPE;

const requestedPath = (root: string, pageFolder: string, request: IncomingMessage): string | null => {
  const pathname = decodeURIComponent(new URL(request.url ?? '/', 'http://localhost').pathname);
  const prefix = `/${LOCAL_ROOT_SEGMENT}/`;
  const fromRoot = root !== pageFolder && pathname.startsWith(prefix);
  const path = fromRoot ? pathname.slice(prefix.length - 1) : pathname;

  if (hasDotSegment(path)) {
    return null;
  }

  const base = fromRoot ? root : pageFolder;
  const absolute = resolve(base, `.${normalize(path)}`);

  return isInside(base, absolute) ? absolute : null;
};

const toServableFile = async (absolute: string): Promise<string | null> => {
  const info = await stat(absolute).catch(() => null);

  if (!info) {
    return null;
  }

  if (!info.isDirectory()) {
    return absolute;
  }

  const indexFile = join(absolute, 'index.html');

  return (await stat(indexFile).catch(() => null))?.isFile() ? indexFile : null;
};

const respond = async (
  root: string,
  pageFolder: string,
  request: IncomingMessage,
  response: ServerResponse,
): Promise<void> => {
  const { port } = request.socket.address() as AddressInfo;

  if (request.headers.host !== `${STATIC_SERVER_HOST}:${port}`) {
    response.writeHead(403, { 'content-type': 'text/plain' }).end('Forbidden');

    return;
  }

  const absolute = requestedPath(root, pageFolder, request);
  const file = absolute ? await toServableFile(absolute) : null;

  if (!file) {
    response.writeHead(404, { 'content-type': 'text/plain' }).end('Not found');

    return;
  }

  const body = await readFile(file);

  response.writeHead(200, { 'content-type': contentTypeFor(file), 'cache-control': 'no-store' });
  response.end(request.method === 'HEAD' ? undefined : body);
};

export const startStaticServer = async (root: string, pageFolder = root): Promise<IStaticServer> => {
  const roots = [resolve(root), resolve(pageFolder)] as const;

  const server = createServer((request, response) => {
    respond(...roots, request, response).catch(() => {
      if (!response.headersSent) {
        response.writeHead(500);
      }

      response.end();
    });
  });

  await new Promise<void>((done) => server.listen(0, STATIC_SERVER_HOST, done));

  const { port } = server.address() as AddressInfo;

  return {
    url: `http://${STATIC_SERVER_HOST}:${port}`,
    close: () =>
      new Promise<void>((done) => {
        server.closeAllConnections();
        server.close(() => done());
      }),
  };
};
