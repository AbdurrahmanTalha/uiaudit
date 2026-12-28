import { existsSync, mkdtempSync, readFileSync, statSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { IAuthConfig, IAuthProfile, ICaptureOptions, ICapturer, IUiauditConfig } from '@uiaudit/core';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import {
  authCheck,
  authExport,
  authLogin,
  authLogout,
  createCapturer,
  ensureAuthGitignore,
  parseDuration,
  sessionFilePath,
} from '../src/index';
import { startAuthTestServer } from './helpers/index';
import type { IAuthTestServer } from './types/index';

const DESKTOP = { name: 'desktop', width: 1000, height: 700 };
const ENV_NAME = 'UIAUDIT_TEST_AUTH_MEMBER';

describe('auth', () => {
  let server: IAuthTestServer;
  let capturer: ICapturer;
  let setupCalls = 0;

  const scriptedProfile = (overrides: Partial<IAuthProfile> = {}): IAuthProfile => ({
    loginUrl: '/login',
    loggedInCheck: { selector: '[data-testid=user-menu]' },
    setup: async (page, env) => {
      setupCalls++;
      await page.goto('/login');
      await page.getByLabel('Email').fill(env.UIAUDIT_EMAIL ?? 'sam@example.com');
      await page.getByLabel('Password').fill('secret');
      await page.getByRole('button', { name: 'Sign in' }).click();
      await page.waitForURL('**/dashboard');
    },
    ...overrides,
  });

  const optionsFor = (cwd: string, auth: IAuthConfig): ICaptureOptions => ({
    cwd,
    viewports: [DESKTOP],
    extractors: [],
    context: null,
    outDir: join(cwd, 'out'),
    states: false,
    a11y: false,
    screenshots: false,
    baseUrl: server.url,
    auth,
  });

  const freshDir = () => mkdtempSync(join(tmpdir(), 'uiaudit-auth-'));

  const headingsOf = (texts: { role: string; text: string }[]) =>
    texts.filter((unit) => unit.role === 'heading').map((unit) => unit.text);

  beforeAll(async () => {
    server = await startAuthTestServer();
    capturer = createCapturer();
  });

  afterAll(async () => {
    await capturer.close();
    await server.close();
  });

  afterEach(() => {
    delete process.env[ENV_NAME];
    setupCalls = 0;
  });

  it('parses durations', () => {
    expect(parseDuration('12h')).toBe(12 * 3600000);
    expect(parseDuration('30m')).toBe(30 * 60000);
    expect(parseDuration('2d')).toBe(2 * 86400000);
    expect(() => parseDuration('soon')).toThrow(/Invalid duration/);
  });

  it('runs scripted setup, saves a private session file and captures logged in', async () => {
    const cwd = freshDir();
    const auth = { default: 'member', profiles: { member: scriptedProfile() } };
    const result = await capturer.capture([{ id: 'dashboard', url: '/dashboard' }], optionsFor(cwd, auth));

    expect(result.errors).toEqual([]);
    expect(setupCalls).toBe(1);
    expect(headingsOf(result.pages[0].text)).toEqual(['Dashboard']);
    expect(result.pages[0].profile).toBe('member');

    const file = sessionFilePath(cwd, 'member');

    expect(statSync(file).mode & 0o777).toBe(0o600);

    const again = await capturer.capture([{ id: 'dashboard', url: '/dashboard' }], optionsFor(cwd, auth));

    expect(again.errors).toEqual([]);
    expect(setupCalls).toBe(1);
  });

  it('captures pages with profile null logged out', async () => {
    const cwd = freshDir();
    const auth = { default: 'member', profiles: { member: scriptedProfile() } };
    const result = await capturer.capture([{ id: 'login', url: '/login', profile: null }], optionsFor(cwd, auth));

    expect(setupCalls).toBe(0);
    expect(result.pages[0].profile).toBeNull();
    expect(headingsOf(result.pages[0].text)).toEqual(['Sign in']);
  });

  it('refreshes a saved session older than maxAge', async () => {
    const cwd = freshDir();
    const auth = { default: 'member', profiles: { member: scriptedProfile({ maxAge: '1h' }) } };

    await capturer.capture([{ id: 'dashboard', url: '/dashboard' }], optionsFor(cwd, auth));

    const twoHoursAgo = new Date(Date.now() - 2 * 3600000);

    utimesSync(sessionFilePath(cwd, 'member'), twoHoursAgo, twoHoursAgo);
    await capturer.capture([{ id: 'dashboard', url: '/dashboard' }], optionsFor(cwd, auth));
    expect(setupCalls).toBe(2);
  });

  it('re-runs setup once when a saved session no longer verifies', async () => {
    const cwd = freshDir();
    const auth = { default: 'member', profiles: { member: scriptedProfile() } };

    await capturer.capture([{ id: 'dashboard', url: '/dashboard' }], optionsFor(cwd, auth));
    server.revokeAll();

    const result = await capturer.capture([{ id: 'dashboard', url: '/dashboard' }], optionsFor(cwd, auth));

    expect(result.errors).toEqual([]);
    expect(setupCalls).toBe(2);
    expect(headingsOf(result.pages[0].text)).toEqual(['Dashboard']);
  });

  it('uses a base64 session from storageStateEnv before anything else', async () => {
    const sourceDir = freshDir();

    const config: IUiauditConfig = {
      baseUrl: server.url,
      auth: { default: 'member', profiles: { member: scriptedProfile() } },
    };

    await capturer.capture([{ id: 'dashboard', url: '/dashboard' }], optionsFor(sourceDir, config.auth!));
    process.env[ENV_NAME] = await authExport('member', config, sourceDir);
    setupCalls = 0;

    const ciDir = freshDir();
    const ciProfile = { loginUrl: '/login', loggedInCheck: { urlExcludes: '/login' }, storageStateEnv: ENV_NAME };

    const result = await capturer.capture(
      [{ id: 'dashboard', url: '/dashboard' }],
      optionsFor(ciDir, { default: 'ci', profiles: { ci: ciProfile } }),
    );

    expect(result.errors).toEqual([]);
    expect(setupCalls).toBe(0);
    expect(headingsOf(result.pages[0].text)).toEqual(['Dashboard']);
  });

  it('stops with auth-expired when there is no session and no setup', async () => {
    const cwd = freshDir();
    const admin = { loginUrl: '/login', loggedInCheck: { urlExcludes: '/login' } };

    const result = await capturer.capture(
      [
        { id: 'dashboard', url: '/dashboard', profile: 'admin' },
        { id: 'public', url: '/login', profile: null },
      ],
      optionsFor(cwd, { profiles: { admin } }),
    );

    expect(result.errors).toEqual([
      { code: 'auth-expired', message: "No session for 'admin'. Run `uiaudit auth login admin`.", target: 'dashboard' },
    ]);

    expect(result.pages.map((page) => page.pageId)).toEqual(['public']);
  });

  it('stops with auth-expired when a stored session is invalid and cannot be refreshed', async () => {
    const cwd = freshDir();
    const admin = { loginUrl: '/login', loggedInCheck: { selector: '[data-testid=user-menu]' } };

    const stale = {
      cookies: [
        {
          name: 'session',
          value: 'stale',
          domain: '127.0.0.1',
          path: '/',
          expires: -1,
          httpOnly: true,
          secure: false,
          sameSite: 'Lax',
        },
      ],
      origins: [],
    };

    const file = sessionFilePath(cwd, 'admin');

    await import('node:fs/promises').then((fs) => fs.mkdir(join(cwd, '.uiaudit', 'auth'), { recursive: true }));
    writeFileSync(file, JSON.stringify(stale));

    const result = await capturer.capture(
      [{ id: 'dashboard', url: '/dashboard', profile: 'admin' }],
      optionsFor(cwd, { profiles: { admin } }),
    );

    expect(result.pages).toEqual([]);
    expect(result.errors[0].code).toBe('auth-expired');
    expect(result.errors[0].message).toContain('uiaudit auth login admin');
  });

  it('reports auth-expired when a page lands on the login url mid-run', async () => {
    const cwd = freshDir();
    const auth = { default: 'member', profiles: { member: scriptedProfile() } };

    const result = await capturer.capture(
      [
        { id: 'dashboard', url: '/dashboard' },
        { id: 'admin', url: '/admin-only' },
      ],
      optionsFor(cwd, auth),
    );

    expect(result.pages.map((page) => page.pageId)).toEqual(['dashboard']);
    expect(result.errors).toEqual([expect.objectContaining({ code: 'auth-expired', target: 'admin' })]);
  });

  it('reports auth-expired, not an HTTP failure, when the login page answers 401', async () => {
    const auth = { default: 'member', profiles: { member: scriptedProfile({ loginUrl: '/login-denied' }) } };

    const result = await capturer.capture([{ id: 'members', url: '/members-only' }], optionsFor(freshDir(), auth));

    expect(result.errors).toEqual([expect.objectContaining({ code: 'auth-expired', target: 'members' })]);
  });

  it('persists session storage through an init script', async () => {
    const cwd = freshDir();

    const profile: IAuthProfile = {
      loggedInCheck: { selector: '[data-testid=ss-menu]' },
      persistSessionStorage: true,
      setup: async (page) => {
        await page.goto('/ss-login');
        await page.waitForURL('**/ss-dashboard');
      },
    };

    const result = await capturer.capture(
      [{ id: 'ss', url: '/ss-dashboard' }],
      optionsFor(cwd, { default: 'ss', profiles: { ss: profile } }),
    );

    expect(result.errors).toEqual([]);
    expect(headingsOf(result.pages[0].text)).toEqual(['Session dashboard']);
    expect(JSON.parse(readFileSync(sessionFilePath(cwd, 'ss'), 'utf8')).sessionStorage[server.url].token).toBe('abc');
  });

  it('logs in, checks, exports and logs out a profile', async () => {
    const cwd = freshDir();

    const config: IUiauditConfig = {
      baseUrl: server.url,
      auth: {
        profiles: {
          member: { loginUrl: '/login-auto', loggedInCheck: { selector: '[data-testid=user-menu]' }, maxAge: '12h' },
        },
      },
    };

    const login = await authLogin('member', config, cwd, { headless: true, timeoutMs: 15000 });

    expect(existsSync(login.path)).toBe(true);
    expect(readFileSync(join(cwd, '.gitignore'), 'utf8')).toContain('.uiaudit/auth/');

    const check = await authCheck('member', config, cwd);

    expect(check).toMatchObject({ profile: 'member', ok: true, source: 'file' });
    expect(check.expiresInMs!).toBeGreaterThan(11 * 3600000);

    const exported = await authExport('member', config, cwd);

    expect(JSON.parse(Buffer.from(exported, 'base64').toString('utf8')).cookies[0].name).toBe('session');

    expect(await authLogout('member', config, cwd)).toBe(true);
    expect(existsSync(login.path)).toBe(false);
    await expect(authExport('member', config, cwd)).rejects.toThrow("No session for 'member'");
    expect((await authCheck('member', config, cwd)).ok).toBe(false);
  });

  it('adds the auth directory to .gitignore only once', async () => {
    const cwd = freshDir();

    writeFileSync(join(cwd, '.gitignore'), 'node_modules');
    expect(await ensureAuthGitignore(cwd)).toBe(true);
    expect(await ensureAuthGitignore(cwd)).toBe(false);
    expect(readFileSync(join(cwd, '.gitignore'), 'utf8')).toBe('node_modules\n.uiaudit/auth/\n');
  });
});
