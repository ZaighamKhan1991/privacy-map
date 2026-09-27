import { useState } from 'react';
import { router } from 'expo-router';
import { View } from 'react-native';
import { useWorkspace } from '../lib/workspace-context';
import { Badge, Body, Button, Card, Heading, Small, styles } from '../components/ui';
import Panel from '../components/Panel';

export default function Settings() {
  const {
    mode,
    remember,
    rememberImports,
    toggleRemember,
    toggleRememberImports,
    rememberNewSources,
    rememberAudits,
    renewAuditConsent,
    renewImportConsent,
    removeSavedCopy,
    reloadSaved,
    clearAll,
    dispatch,
  } = useWorkspace();
  const [confirm, setConfirm] = useState<'clear' | 'demo' | 'reload' | null>(null);
  return (
    <View style={styles.stack}>
      <Heading level={1}>Your workspace, your choice.</Heading>
      <Card>
        <Heading>Workspace</Heading>
        <Body muted>
          Demo and personal data stay separate. Switching keeps your current session’s selections
          and progress.
        </Body>
        <View style={styles.row}>
          <Button
            label="Switch to demo"
            selected={mode === 'demo'}
            onPress={() => {
              dispatch({ type: 'MODE', mode: 'demo' });
              router.replace('/overview');
            }}
          />
          <Button
            label="Switch to personal"
            selected={mode === 'personal'}
            onPress={() => {
              dispatch({ type: 'MODE', mode: 'personal' });
              router.replace('/overview');
            }}
          />
        </View>
        <Button label="Welcome screen" variant="quiet" onPress={() => router.push('/')} />
      </Card>
      <Card>
        <Heading>Discover companies from your own records</Heading>
        <Body>
          Choose a downloaded mail export or connect Gmail with your permission. Review each
          suggestion and attach evidence to companies you confirm.
        </Body>
        <Button label="Import mail export" onPress={() => router.push('/import')} />
        <Button label="Connect Gmail" onPress={() => router.push('/import?source=gmail')} />
      </Card>
      <Card>
        <Heading>Local storage</Heading>
        <Badge>{remember ? 'Remembering personal workspace' : 'Session only by default'}</Badge>
        <Body>
          Privacy Map keeps your selections and task progress in memory. Demo progress is always
          session-only. Mail discovery reads a local export or Gmail headers after your permission.
          Gmail access tokens stay only in page memory, never in saved workspace data.
        </Body>
        <Body muted>
          Remember saves manual catalog selections and their action status in this browser’s local
          storage. Confirmed imports, including catalog companies added only through import, need
          the separate choice below. Local storage is not encrypted and is not shared with other
          devices.
        </Body>
        <Button
          label={remember ? 'Turn off Remember on this device' : 'Remember on this device'}
          selected={remember}
          onPress={toggleRemember}
        />
        <Small>
          Turning this off removes the saved copy and keeps your current in-memory session. Without
          a saved copy, reloading starts a new personal workspace. Native persistence is unavailable
          in this version.
        </Small>
        {!remember && <Button label="Remove saved copy" onPress={removeSavedCopy} />}
        <Button label="Reload saved workspace" onPress={() => setConfirm('reload')} />
        <Small>
          Enabling saving replaces the previous saved copy with your current workspace. Reload the
          saved workspace first if you want to use that copy.
        </Small>
        <Heading>Save import details separately</Heading>
        <Body>
          The updated choice also saves your structured self-audit answers, question kinds, and
          report dates. No account details or free text are saved.
        </Body>
        <Body>
          Confirmed domains can reveal sensitive relationships. This separate choice saves
          discovered domains, your category labels, observed signal classes and count, import dates,
          Gmail read scope when applicable, and rejected domains. This choice also saves confirmed
          password-file site domains with source type, URL-column name, row counts, and check run
          dates. Subjects, usernames, passwords, full URLs, message bodies, filenames, the review
          queue, and parse summaries are never saved.
        </Body>
        <Button
          label={
            rememberImports
              ? 'Stop saving import details'
              : 'Save confirmed import details on this device'
          }
          selected={rememberImports}
          disabled={!remember}
          onPress={toggleRememberImports}
        />
        <Small>
          {rememberImports
            ? 'Import saving is on. Turning it off removes import details from the saved copy while keeping this session.'
            : 'Import saving is off. Enable Remember first, then make this separate choice if you want it.'}
        </Small>
        {rememberImports && !rememberNewSources && (
          <>
            <Body>
              Your earlier consent saves mail imports only. New saved-login domains and check
              history remain session-only until you accept the updated saving choice.
            </Body>
            <Button label="Allow saving new import sources" onPress={renewImportConsent} />
          </>
        )}
        {rememberImports && rememberNewSources && !rememberAudits && (
          <>
            <Body>
              Your earlier saving choice does not include self-audit answers. They remain
              session-only until you accept this update.
            </Body>
            <Button label="Allow saving self-audit answers" onPress={renewAuditConsent} />
          </>
        )}
        <Small>
          Saved tabs share personal selections and progress. Changes from another saved tab update
          this tab when there are no pending saved edits. Conflicts preserve your current session
          and pause saving instead of silently discarding edits. Removing the saved copy turns
          Remember off in other tabs; their in-memory sessions remain until closed or cleared.
        </Small>
        <Small>
          Opening a company puts its ID in the page URL and browser history. Clear all app data does
          not remove browser history.
        </Small>
      </Card>
      <Card>
        <Heading>Start fresh</Heading>
        <Button label="Reset demo" onPress={() => setConfirm('demo')} />
        <Button label="Clear all app data" variant="danger" onPress={() => setConfirm('clear')} />
        <Small>
          Only Privacy Map’s v1/v2 saved records and this tab’s save-failure marker are removed.
          Other browser data and your original export file are left alone.
        </Small>
      </Card>
      <Card>
        <Heading>About Privacy Map</Heading>
        <Small>Version 0.4.1 · Clearer tables</Small>
        <Body>
          A small workspace for tracking companies you select or confirm from mail records, reading
          selected public policy facts, estimating possible holdings from mail patterns, comparing
          company domains with a bundled public breach list, and preparing request templates.
        </Body>
        <Body muted>
          Demo findings, sources, scores, dates, and companies are fictional. Personal exposure
          scores are not assessed. Company breach reports do not establish your inclusion. AI,
          broker, personal breach-address checks, and removal integrations are not connected. Gmail
          header access is available with explicit Google permission and app-owner setup. Local file
          import is available on web. There is no login, analytics, advertising, or background scan.
        </Body>
        <Small>
          Next: review a company’s mail clues and prepare a data-access request to learn more.
          Request contacts are unverified guesses. Fill placeholders in your own mail app; Privacy
          Map never collects your identity details or sends a request.
        </Small>
      </Card>
      {confirm && (
        <Panel
          title={
            confirm === 'clear'
              ? 'Clear all app data?'
              : confirm === 'reload'
                ? 'Reload saved workspace?'
                : 'Reset demo?'
          }
          onClose={() => setConfirm(null)}
        >
          <Body>
            {confirm === 'clear'
              ? 'Remove personal selections, action progress, all import metadata and decisions, saved personal data, and current demo progress. This cannot be undone. Your original file and data held by companies are unchanged.'
              : confirm === 'reload'
                ? 'Replace your current personal session, including unsaved imports and decisions, with the saved workspace. Unsaved changes will be discarded. The saved consent choices will apply.'
                : 'Restore the fictional company set and clear its example action progress. Personal data will be kept.'}
          </Body>
          <Button
            label={
              confirm === 'clear'
                ? 'Confirm clear all app data'
                : confirm === 'reload'
                  ? 'Confirm reload saved workspace'
                  : 'Confirm reset demo'
            }
            variant="danger"
            onPress={() => {
              if (confirm === 'clear') {
                clearAll();
                router.replace('/');
              } else if (confirm === 'reload') reloadSaved();
              else dispatch({ type: 'RESET_DEMO' });
              setConfirm(null);
            }}
          />
          <Button label="Cancel" onPress={() => setConfirm(null)} />
        </Panel>
      )}
    </View>
  );
}
