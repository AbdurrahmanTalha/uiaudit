import { randomUUID } from 'node:crypto';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { IAuthTestServer } from '../types/index';

const page = (body: string): string =>
  `<!doctype html><html><head><title>App</title></head><body>${body}</body></html>`;

const LOGIN_PAGE = page(`
  <h1>Sign in</h1>
  <form method="post" action="/login">
    <label for="email">Email</label><input id="email" name="email">
    <label for="password">Password</label><input id="password" name="password" type="password">
    <button type="submit">Sign in</button>
  </form>`);

const DASHBOARD_PAGE = page(`<h1>Dashboard</h1><nav data-testid="user-menu">Signed in</nav>`);

const SESSION_STORAGE_LOGIN = page(
  `<script>sessionStorage.setItem('token', 'abc'); location.href = '/ss-dashboard';</script>`,
);

const SESSION_STORAGE_DASHBOARD = page(`<h1 id="state">Checking</h1><script>
  const ok = sessionStorage.getItem('token') === 'abc';
  document.getElementById('state').textContent = ok ? 'Session dashboard' : 'No session';
  if (ok) document.body.insertAdjacentHTML('beforeend', '<div data-testid="ss-menu">Menu</div>');
</script>`);

const readBody = (request: IncomingMessage): Promise<string> =>
  new Promise((done) => {
    let body = '';

    request.on('data', (chunk) => (body += chunk));
    request.on('end', () => done(body));
  });

const cookieToken = (request: IncomingMessage): string | null =>
  /(?:^|;\s*)session=([^;]+)/.exec(request.headers.cookie ?? '')?.[1] ?? null;

export const startAuthTestServer = async (): Promise<IAuthTestServer> => {
  const validTokens = new Set<string>();

  const grant = (response: ServerResponse): void => {
    const token = randomUUID();

    validTokens.add(token);
    response.writeHead(302, { 'set-cookie': `session=${token}; Path=/; HttpOnly`, location: '/dashboard' }).end();
  };

  const html = (response: ServerResponse, body: string): void => {
    response.writeHead(200, { 'content-type': 'text/html' }).end(body);
  };

  const redirectToLogin = (response: ServerResponse): void => {
    response.writeHead(302, { location: '/login' }).end();
  };

  const handle = async (request: IncomingMessage, response: ServerResponse): Promise<void> => {
    const path = new URL(request.url ?? '/', 'http://localhost').pathname;
    const loggedIn = validTokens.has(cookieToken(request) ?? '');

    if (path === '/login' && request.method === 'POST') {
      const form = new URLSearchParams(await readBody(request));

      return form.get('password') === 'secret' ? grant(response) : html(response, LOGIN_PAGE);
    }

    if (path === '/login') {
      return html(response, LOGIN_PAGE);
    }

    if (path === '/login-auto') {
      return grant(response);
    }

    if (path === '/ss-login') {
      return html(response, SESSION_STORAGE_LOGIN);
    }

    if (path === '/ss-dashboard') {
      return html(response, SESSION_STORAGE_DASHBOARD);
    }

    if (path === '/admin-only') {
      return redirectToLogin(response);
    }

    if (path === '/members-only') {
      response.writeHead(302, { location: '/login-denied' }).end();

      return;
    }

    if (path === '/login-denied') {
      response.writeHead(401, { 'content-type': 'text/html' }).end(LOGIN_PAGE);

      return;
    }

    if (path === '/dashboard' || path === '/') {
      return loggedIn ? html(response, DASHBOARD_PAGE) : redirectToLogin(response);
    }

    response.writeHead(404).end();
  };

  const server = createServer((request, response) => void handle(request, response));

  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));

  const { port } = server.address() as AddressInfo;

  return {
    url: `http://127.0.0.1:${port}`,
    revokeAll: () => validTokens.clear(),
    close: () =>
      new Promise<void>((done) => {
        server.closeAllConnections();
        server.close(() => done());
      }),
  };
};
