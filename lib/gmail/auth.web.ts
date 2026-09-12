import { z } from 'zod';
import { GMAIL_SCOPE, GmailError, GmailReadOptions, readGmail } from './api';

export const GOOGLE_SCRIPT = 'https://accounts.google.com/gsi/client';
export const validClientId = (id: string) =>
  /^\d+-[a-zA-Z0-9_-]+\.apps\.googleusercontent\.com$/.test(id);
const tokenSchema = z.object({
  access_token: z
    .string()
    .min(1)
    .max(8192)
    .regex(/^[\x21-\x7e]+$/),
  expires_in: z.coerce.number().int().min(1).max(86400),
  token_type: z.string().refine((t) => t.toLowerCase() === 'bearer'),
  scope: z.string().max(4096),
});
type GoogleOAuth = {
  initTokenClient(config: {
    client_id: string;
    scope: string;
    include_granted_scopes: boolean;
    prompt: string;
    callback: (response: unknown) => void;
    error_callback: (error: { type: string }) => void;
  }): { requestAccessToken(): void };
  revoke(token: string, callback: (response: { successful?: boolean }) => void): void;
};
const googleApi = () =>
  (window as unknown as { google?: { accounts?: { oauth2?: GoogleOAuth } } }).google?.accounts
    ?.oauth2;
let library: Promise<GoogleOAuth> | null = null;
export function loadGoogle(): Promise<GoogleOAuth> {
  if (googleApi()) return Promise.resolve(googleApi()!);
  if (library) return library;
  library = new Promise<GoogleOAuth>((resolve, reject) => {
    const script = document.createElement('script');
    const fail = () => {
      clearTimeout(timer);
      script.remove();
      library = null;
      reject(new Error('Google sign-in could not load. Check your connection and try again.'));
    };
    const timer = setTimeout(fail, 15000);
    script.src = GOOGLE_SCRIPT;
    script.async = true;
    script.referrerPolicy = 'no-referrer';
    script.onload = () => {
      clearTimeout(timer);
      const api = googleApi();
      if (api) resolve(api);
      else fail();
    };
    script.onerror = fail;
    document.head.appendChild(script);
  });
  return library;
}
export type ConnectionState = {
  status: 'off' | 'loading' | 'ready' | 'authorizing' | 'connected' | 'reading' | 'revoking';
  message: string;
};
export function createGmailConnection(update: (state: ConnectionState) => void) {
  let api: GoogleOAuth | null = null,
    clientId = '',
    token = '',
    generation = 0,
    disposed = false;
  let controller: AbortController | null = null;
  let timeout: ReturnType<typeof setTimeout> | undefined,
    expiry: ReturnType<typeof setTimeout> | undefined;
  let status: ConnectionState['status'] = 'off';
  const emit = (next: ConnectionState['status'], message = '') => {
    status = next;
    if (!disposed) update({ status: next, message });
  };
  const drop = () => {
    generation++;
    controller?.abort();
    controller = null;
    token = '';
    clearTimeout(timeout);
    clearTimeout(expiry);
  };
  return {
    resetSetup() {
      if (disposed || status !== 'ready') return;
      drop();
      api = null;
      clientId = '';
      emit('off');
    },
    async prepare(id: string) {
      if (!validClientId(id) || disposed || !['off', 'ready'].includes(status)) return;
      clientId = id;
      const attempt = ++generation;
      emit('loading');
      try {
        const loaded = await loadGoogle();
        if (generation !== attempt || disposed) return;
        api = loaded;
        emit('ready');
      } catch {
        if (generation === attempt)
          emit('off', 'Google sign-in could not load. Check your connection and try again.');
      }
    },
    authorize() {
      if (!api || status !== 'ready' || disposed) return;
      const attempt = ++generation;
      emit('authorizing');
      timeout = setTimeout(() => {
        if (generation === attempt) {
          drop();
          emit('ready', 'Sign-in did not finish. Try again.');
        }
      }, 120000);
      const fail = (message: string) => {
        if (generation !== attempt || disposed) return;
        drop();
        emit('ready', message);
      };
      try {
        const client = api.initTokenClient({
          client_id: clientId,
          scope: GMAIL_SCOPE,
          include_granted_scopes: false,
          prompt: 'consent select_account',
          error_callback: (error) =>
            fail(
              error.type === 'popup_failed_to_open'
                ? 'Google could not open its sign-in window. Allow popups and try again.'
                : 'Google sign-in was closed or could not finish. Nothing was read.',
            ),
          callback: (response) => {
            if (generation !== attempt || disposed) return;
            clearTimeout(timeout);
            const parsed = tokenSchema.safeParse(response);
            if (
              !parsed.success ||
              parsed.data.scope
                .split(/\s+/)
                .filter(Boolean)
                .some((scope) => scope !== GMAIL_SCOPE) ||
              !parsed.data.scope.split(/\s+/).includes(GMAIL_SCOPE)
            ) {
              fail(
                'Gmail metadata permission was not granted as requested. Nothing was read. Try again and review the permission.',
              );
              return;
            }
            token = parsed.data.access_token;
            expiry = setTimeout(
              () => {
                drop();
                emit('ready', 'Gmail access expired. Choose your account again to read more.');
              },
              Math.max(0, parsed.data.expires_in * 1000 - 5000),
            );
            emit('connected', 'Google access is ready. Choose Read Gmail headers to start.');
          },
        });
        // Called synchronously by the second user click, preserving the browser's popup gesture.
        client.requestAccessToken();
      } catch {
        fail('Google sign-in could not start. Check the client ID and authorized website origin.');
      }
    },
    async read(options: GmailReadOptions, onProgress: (count: number) => void) {
      if (!token || status !== 'connected') return null;
      const attempt = generation;
      controller = new AbortController();
      emit('reading');
      try {
        const result = await readGmail(token, options, controller.signal, onProgress);
        if (disposed || attempt !== generation) return null;
        emit(
          'connected',
          'Reading complete. Review suggestions below; nothing was added automatically.',
        );
        return result;
      } catch (error) {
        if (disposed || attempt !== generation) return null;
        if (error instanceof GmailError && error.code === 'AUTH') {
          drop();
          emit('ready', error.message);
        } else
          emit(
            'connected',
            error instanceof GmailError
              ? error.message
              : 'Reading stopped. No partial suggestions were added.',
          );
        return null;
      } finally {
        if (attempt === generation) controller = null;
      }
    },
    cancelRead() {
      if (status !== 'reading') return;
      generation++;
      controller?.abort();
      controller = null;
      emit('connected', 'Reading cancelled. No partial suggestions were added.');
    },
    cancelSignIn() {
      if (!['authorizing', 'loading'].includes(status)) return;
      drop();
      emit(
        api ? 'ready' : 'off',
        'Sign-in cancelled here. Close any Google popup. If you granted permission there, remove it in your Google account.',
      );
    },
    async revoke() {
      if (!token || !api || disposed || status === 'revoking') return;
      const revokeToken = token,
        oauth = api;
      drop();
      emit('revoking');
      const result = await new Promise<boolean>((resolve) => {
        const timer = setTimeout(() => resolve(false), 10000);
        try {
          oauth.revoke(revokeToken, (response) => {
            clearTimeout(timer);
            resolve(response.successful === true);
          });
        } catch {
          clearTimeout(timer);
          resolve(false);
        }
      });
      emit(
        'ready',
        result
          ? 'Disconnected. Google confirmed access was revoked. Confirmed suggestions remain until you remove them.'
          : 'Access was cleared from this page, but Google revocation was not confirmed. Remove Privacy Map in your Google account permissions.',
      );
    },
    dispose() {
      disposed = true;
      drop();
      api = null;
      clientId = '';
    },
  };
}
