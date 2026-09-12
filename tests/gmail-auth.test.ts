// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import {
  ConnectionState,
  createGmailConnection,
  loadGoogle,
  validClientId,
} from '../lib/gmail/auth.web';
import { GMAIL_SCOPE } from '../lib/gmail/api';
type Config = Parameters<Awaited<ReturnType<typeof loadGoogle>>['initTokenClient']>[0];
let config: Config;
let updates: ConnectionState[];
let connection: ReturnType<typeof createGmailConnection>;
const response = {
  access_token: 'SECRET_ACCESS_TOKEN',
  token_type: 'Bearer',
  expires_in: 3600,
  scope: GMAIL_SCOPE,
};
const authorize = async () => {
  await connection.prepare('12345-test.apps.googleusercontent.com');
  connection.authorize();
};
beforeEach(() => {
  updates = [];
  Object.defineProperty(window, 'google', {
    configurable: true,
    value: {
      accounts: {
        oauth2: {
          initTokenClient: vi.fn((value: Config) => {
            config = value;
            return { requestAccessToken: vi.fn() };
          }),
          revoke: vi.fn((_token: string, cb: (r: { successful: boolean }) => void) =>
            cb({ successful: true }),
          ),
        },
      },
    },
  });
  connection = createGmailConnection((value) => updates.push(value));
});
afterEach(() => {
  connection.dispose();
  Reflect.deleteProperty(window, 'google');
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
it('only authorizes after an explicit call, requests narrow scopes, and does not expose tokens in UI state', async () => {
  expect(updates).toEqual([]);
  expect(validClientId('client-secret')).toBe(false);
  await connection.prepare('not-a-client');
  expect(updates).toEqual([]);
  await authorize();
  expect(config).toMatchObject({
    scope: GMAIL_SCOPE,
    include_granted_scopes: false,
    prompt: 'consent select_account',
  });
  config.callback(response);
  expect(updates.at(-1)?.status).toBe('connected');
  expect(JSON.stringify(updates)).not.toContain('SECRET_ACCESS_TOKEN');
  expect(localStorage.length).toBe(0);
  expect(sessionStorage.length).toBe(0);
});
it('rejects denied, missing, and broader-than-requested permission responses', async () => {
  for (const value of [
    { error: 'access_denied', error_description: 'PRIVATE_ERROR' },
    { ...response, scope: '' },
    { ...response, scope: `${GMAIL_SCOPE} https://mail.google.com/` },
  ]) {
    await authorize();
    config.callback(value);
    expect(updates.at(-1)?.status).toBe('ready');
    expect(JSON.stringify(updates)).not.toContain('PRIVATE_ERROR');
    expect(await connection.read({ mailbox: 'INBOX', limit: 100 }, () => {})).toBeNull();
  }
});
it('ignores late Google callbacks after cancellation and disposal', async () => {
  await authorize();
  const late = config.callback;
  connection.cancelSignIn();
  late(response);
  expect(updates.at(-1)?.status).toBe('ready');
  await authorize();
  const afterLeave = config.callback;
  connection.dispose();
  const count = updates.length;
  afterLeave(response);
  expect(updates).toHaveLength(count);
});
it('allows correcting setup after failed consent without reviving an abandoned grant', async () => {
  await authorize();
  const late = config.callback;
  connection.resetSetup();
  expect(updates.at(-1)?.status).toBe('authorizing');
  connection.cancelSignIn();
  connection.resetSetup();
  expect(updates.at(-1)?.status).toBe('off');
  late(response);
  expect(updates.at(-1)?.status).toBe('off');
  connection.authorize();
  expect(updates.at(-1)?.status).toBe('off');
  await connection.prepare('67890-corrected.apps.googleusercontent.com');
  connection.authorize();
  expect(config.client_id).toBe('67890-corrected.apps.googleusercontent.com');
  config.callback(response);
  expect(updates.at(-1)?.status).toBe('connected');
});
it('handles popup failure and timeout without exposing provider error details', async () => {
  vi.useFakeTimers();
  await authorize();
  config.error_callback({ type: 'popup_failed_to_open' });
  expect(updates.at(-1)?.message).toContain('Allow popups');
  connection.authorize();
  await vi.advanceTimersByTimeAsync(120000);
  expect(updates.at(-1)?.status).toBe('ready');
});
it('expires temporary access without a background refresh', async () => {
  vi.useFakeTimers();
  await authorize();
  config.callback({ ...response, expires_in: 10 });
  await vi.advanceTimersByTimeAsync(5000);
  expect(updates.at(-1)?.message).toContain('expired');
  expect(await connection.read({ mailbox: 'INBOX', limit: 100 }, () => {})).toBeNull();
});
it('clears tokens on revoke and reports whether Google confirmed it', async () => {
  await authorize();
  config.callback(response);
  await connection.revoke();
  expect(updates.at(-1)?.message).toContain('confirmed access was revoked');
  expect(await connection.read({ mailbox: 'INBOX', limit: 100 }, () => {})).toBeNull();
});
it('does not claim revocation if Google never responds', async () => {
  vi.useFakeTimers();
  const api = await loadGoogle();
  api.revoke = () => {};
  await authorize();
  config.callback(response);
  const pending = connection.revoke();
  await vi.advanceTimersByTimeAsync(10000);
  await pending;
  expect(updates.at(-1)?.message).toContain('revocation was not confirmed');
  expect(await connection.read({ mailbox: 'INBOX', limit: 100 }, () => {})).toBeNull();
});
