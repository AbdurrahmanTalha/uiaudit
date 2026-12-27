import { readFile, stat } from 'node:fs/promises';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { CONTENT_TYPES, DEFAULT_CONTENT_TYPE, STATIC_SERVER_HOST } from '../constants/index';
import type { IStaticServer } from '../types/index';

const contentTypeFor = (filePath: string): string =>
  CONTENT_TYPES[extname(filePath).toLowerCase()] ?? DEFAULT_CONTENT_TYPE;

const requestedPath = (root: string, request: IncomingMessage): string | null => {
  const pathname = decodeURIComponent(new URL(request.url ?? '/', 'http://localhost').pathname);
  const absolute = resolve(root, `.${normalize(pathname)}`);
  const insideRoot = absolute === root || absolute.startsWith(root.endsWith(sep) ? root : `${root}${sep}`);

  return insideRoot ? absolute : null;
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

const findFile = async (roots: string[], request: IncomingMessage): Promise<string | null> => {
  for (const root of roots) {
    const absolute = requestedPath(root, request);
    const file = absolute ? await toServableFile(absolute) : null;

    if (file) {
      return file;
    }
  }

  return null;
};

const respond = async (roots: string[], request: IncomingMessage, response: ServerResponse): Promise<void> => {
  const file = await findFile(roots, request);

  if (!file) {
    response.writeHead(404, { 'content-type': 'text/plain' }).end('Not found');

    return;
  }

  const body = await readFile(file);

  response.writeHead(200, { 'content-type': contentTypeFor(file), 'cache-control': 'no-store' });
  response.end(request.method === 'HEAD' ? undefined : body);
};

export const startStaticServer = async (root: string, fallback = root): Promise<IStaticServer> => {
  const roots = [...new Set([resolve(root), resolve(fallback)])];

  const server = createServer((request, response) => {
    respond(roots, request, response).catch(() => {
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
