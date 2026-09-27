import { useEffect, useLayoutEffect, useId, useRef, useState } from 'react';
import { View } from 'react-native';
import { createGmailConnection, ConnectionState, validClientId } from '../lib/gmail/auth.web';
import { GmailReadOptions } from '../lib/gmail/api';
import { Body, Button, Card, Filters, Heading, Small, styles } from './ui';
import { openReviewedUrl } from './EvidencePanel';
import type { GmailConnectProps } from './GmailConnect';

// Expo replaces this exact public variable at bundle time; it is not a Node runtime dependency.
declare const process: { env: { EXPO_PUBLIC_GOOGLE_CLIENT_ID?: string } };

export default function GmailConnect({
  onResult,
  onBusy,
  onForget,
  rememberImports,
  onAccessChange,
}: GmailConnectProps) {
  const id = useId();
  const focusRoot = useRef<HTMLDivElement>(null);
  const focusOwned = useRef(false);
  const statusFocus = useRef<HTMLDivElement>(null);
  const [clientId, setClientId] = useState(process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID?.trim() ?? '');
  const [state, setState] = useState<ConnectionState>({ status: 'off', message: '' });
  const connection = useRef<ReturnType<typeof createGmailConnection> | null>(null);
  const [mailbox, setMailbox] = useState<GmailReadOptions['mailbox']>('INBOX');
  const [limit, setLimit] = useState<GmailReadOptions['limit']>(100);
  const [progress, setProgress] = useState(0);
  const [linkError, setLinkError] = useState('');
  const busy = ['loading', 'authorizing', 'reading', 'revoking'].includes(state.status);
  useEffect(() => {
    onBusy(busy);
  }, [busy, onBusy]);
  const hasAccess = ['connected', 'reading'].includes(state.status);
  useEffect(() => {
    onAccessChange?.(hasAccess);
    return () => onAccessChange?.(false);
  }, [hasAccess, onAccessChange]);
  useEffect(() => {
    const active = createGmailConnection(setState);
    connection.current = active;
    return () => {
      active.dispose();
      connection.current = null;
    };
  }, []);
  useEffect(() => {
    const track = (event: FocusEvent) => {
      if (event.target !== document.body)
        focusOwned.current = !!focusRoot.current?.contains(event.target as Node);
    };
    document.addEventListener('focusin', track);
    return () => document.removeEventListener('focusin', track);
  }, []);
  useLayoutEffect(() => {
    if (!focusOwned.current || document.activeElement !== document.body) return;
    const next = focusRoot.current?.querySelector<HTMLElement>(
      `[data-testid="gmail-focus-${state.status}"]`,
    );
    (next ?? statusFocus.current)?.focus();
  }, [state.status]);
  return (
    <div
      ref={focusRoot}
      onFocusCapture={() => {
        focusOwned.current = true;
      }}
    >
      <View style={styles.stack}>
        <Heading>Read directly from Gmail</Heading>
        <Body>
          Choose your Google account and allow access to email headers. We request sender and
          subject headers to suggest companies. Message bodies and attachments are not requested,
          and the app cannot send, delete, or change mail with this permission.
        </Body>
        <Small>
          Google’s permission covers mail metadata across your account; the folder and message limit
          below restrict what this app reads. Subjects and sender addresses are used temporarily in
          this browser. Only company domains, signal classes, counts, read dates, and the read scope
          join the review queue.
        </Small>
        <Body>
          Connecting contacts Google and loads Google’s sign-in service. Gmail headers travel
          directly from Google to your browser. No Privacy Map server receives them, and nothing is
          sent to AI services.
        </Body>
        <Small>
          {rememberImports
            ? 'Your Save import details choice is on. Confirmed Gmail suggestions and rejected domains will be saved, unencrypted, on this device. The pending queue is never saved. You can turn saving off in Settings before reading.'
            : 'Gmail suggestions stay in this session. Saving confirmed details and rejection decisions requires the separate Save import details choice in Settings.'}
        </Small>
        {state.status === 'off' && (
          <Card>
            <Heading>Google connection setup</Heading>
            <Small>
              {validClientId(clientId)
                ? 'This app has a Google web client ID. Continue to choose an account.'
                : 'The app owner must enable Gmail API and create a Google OAuth Web application client. Setup instructions are in docs/GMAIL_SETUP.md in the project. Enter its public client ID below for this session, or configure it for the app.'}
            </Small>
            <label htmlFor={id} style={{ color: '#233C36', fontSize: 16 }}>
              Google OAuth web client ID
            </label>
            <input
              id={id}
              value={clientId}
              onChange={(e) => setClientId(e.target.value.trim())}
              autoComplete="off"
              spellCheck={false}
              placeholder="123456789-example.apps.googleusercontent.com"
              style={{
                width: '100%',
                minWidth: 0,
                minHeight: 48,
                padding: 10,
                border: '1px solid #7A8A80',
                borderRadius: 10,
              }}
            />
            <Small>
              This is a public app identifier, not your password. A client secret is not used.
            </Small>
            <Button
              testID="gmail-focus-off"
              label="Connect Gmail"
              variant="primary"
              disabled={!validClientId(clientId)}
              onPress={() => void connection.current?.prepare(clientId)}
            />
          </Card>
        )}
        {state.status === 'ready' && (
          <View style={{ gap: 12 }}>
            <Button
              testID="gmail-focus-ready"
              label="Choose Google account"
              variant="primary"
              onPress={() => connection.current?.authorize()}
            />
            <Button
              label="Change Google connection setup"
              variant="quiet"
              onPress={() => connection.current?.resetSetup()}
            />
          </View>
        )}
        {state.status === 'loading' && <Body>Loading Google sign-in…</Body>}
        {state.status === 'authorizing' && (
          <Body>Finish choosing your account and permissions in the Google window.</Body>
        )}
        {['loading', 'authorizing'].includes(state.status) && (
          <Button
            testID={`gmail-focus-${state.status}`}
            label="Cancel Google sign-in"
            onPress={() => connection.current?.cancelSignIn()}
          />
        )}
        <Filters
          label="Mail to read"
          disabled={busy}
          options={['Inbox', 'All mail']}
          value={mailbox === 'INBOX' ? 'Inbox' : 'All mail'}
          onChange={(v) => {
            if (!busy) setMailbox(v === 'Inbox' ? 'INBOX' : 'ALL_MAIL');
          }}
        />
        <Filters
          label="Maximum messages"
          disabled={busy}
          options={['100', '500', '1000']}
          value={String(limit)}
          onChange={(v) => {
            if (!busy) setLimit(Number(v) as GmailReadOptions['limit']);
          }}
        />
        <Small>
          Inbox excludes archived mail. All mail also includes archived and sent messages. Spam and
          trash are excluded. This reads up to your limit in Google’s returned order; it is not a
          complete history or a date-based search. Confirmed companies and rejected domains from
          previous reads stay reviewed, even if you choose another account.
        </Small>
        {state.status === 'connected' && (
          <Button
            testID="gmail-focus-connected"
            label="Read Gmail headers"
            variant="primary"
            onPress={() => {
              setProgress(0);
              void connection.current?.read({ mailbox, limit }, setProgress).then((result) => {
                if (result) onResult(result);
              });
            }}
          />
        )}
        <View
          style={{ gap: 12 }}
          aria-live="polite"
          aria-atomic
          role={state.status === 'reading' ? 'status' : undefined}
        >
          {state.status === 'reading' && (
            <>
              <Body>
                Reading Gmail headers… {progress} of at most {limit} messages
              </Body>
              <progress
                aria-label="Gmail reading progress"
                max={limit}
                value={progress}
                style={{ width: '100%' }}
              />
              <Button
                testID="gmail-focus-reading"
                label="Cancel Gmail read"
                onPress={() => connection.current?.cancelRead()}
              />
            </>
          )}
        </View>
        {['connected', 'reading'].includes(state.status) && (
          <Button
            label="Disconnect and revoke Google access"
            onPress={() => void connection.current?.revoke()}
          />
        )}
        {state.status === 'revoking' && (
          <Body>Clearing temporary access and asking Google to revoke permission…</Body>
        )}
        <div
          ref={statusFocus}
          tabIndex={-1}
          aria-label="Gmail connection status"
          role="status"
          aria-live="polite"
          aria-atomic
        >
          {state.message ? <Body>{state.message}</Body> : null}
        </div>
        <Small>
          Access tokens are kept only in this page’s memory. Leaving this page, changing mode, or
          reloading stops reading and clears the token here. Google’s permission remains until
          revoked. There is no automatic reading or background refresh. A new read replaces pending
          suggestions; it never adds companies automatically.
        </Small>
        <Button
          label="Manage Google account permissions ↗"
          variant="quiet"
          onPress={() =>
            void openReviewedUrl('https://myaccount.google.com/connections').catch(() =>
              setLinkError(
                'Could not open Google permissions. Open myaccount.google.com/connections yourself.',
              ),
            )
          }
        />
        <Button
          label="Forget this import"
          onPress={() => {
            connection.current?.cancelRead();
            onForget();
          }}
        />
        <Small>
          Forget clears pending suggestions and the summary. Confirmed companies and rejection
          decisions remain until removed or cleared in Settings. It does not revoke Google
          permission.
        </Small>
        {Boolean(linkError) && <Body>{linkError}</Body>}
      </View>
    </div>
  );
}
