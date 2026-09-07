import { useState } from 'react';
import { router } from 'expo-router';
import { View } from 'react-native';
import { useWorkspace } from '../lib/workspace-context';
import { Badge, Body, Button, Card, Heading, Small, styles } from '../components/ui';
import Panel from '../components/Panel';

export default function Settings() {
  const { mode, remember, toggleRemember, removeSavedCopy, clearAll, dispatch } = useWorkspace();
  const [confirm, setConfirm] = useState<'clear' | 'demo' | null>(null);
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
        <Heading>Local storage</Heading>
        <Badge>{remember ? 'Remembering personal workspace' : 'Session only by default'}</Badge>
        <Body>
          Privacy Map keeps your selected company IDs and task progress in memory. Demo progress is
          always session-only. No name, email, phone number, or account credentials are requested.
        </Body>
        <Body muted>
          If you opt in, only personal company IDs and action status are saved in this browser’s
          local storage. Ordinary local storage is not encrypted secret storage. It is not shared
          with other devices.
        </Body>
        <Button
          label={remember ? 'Turn off Remember on this device' : 'Remember on this device'}
          selected={remember}
          onPress={toggleRemember}
        />
        <Small>
          Turning this off removes the saved copy and keeps your current in-memory session. Without
          a saved copy, reloading starts a new personal workspace. Native persistence is unavailable
          in v0.1.
        </Small>
        {!remember && <Button label="Remove saved copy" onPress={removeSavedCopy} />}
        <Small>
          Saved tabs share personal selections and progress. Changes from another saved tab replace
          this tab’s saved workspace. Removing the saved copy turns Remember off in other tabs;
          their in-memory sessions remain until closed or cleared.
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
          Only Privacy Map’s own saved record is removed. Other browser data is left alone.
        </Small>
      </Card>
      <Card>
        <Heading>About Privacy Map</Heading>
        <Small>Version 0.1.0</Small>
        <Body>
          A small workspace for manually tracking companies, reading selected public policy facts,
          and recording your own privacy steps.
        </Body>
        <Body muted>
          Demo findings, sources, scores, dates, and companies are fictional. Personal exposure
          scores are not assessed. AI, broker, breach, inbox, and removal integrations are not
          connected. There is no login, analytics, advertising, or background scan.
        </Body>
        <Small>
          Possible next experiment: a private, consented Gmail sender-metadata review, followed
          separately by one consented AI-assisted search check. Neither is available here.
        </Small>
      </Card>
      {confirm && (
        <Panel
          title={confirm === 'clear' ? 'Clear all app data?' : 'Reset demo?'}
          onClose={() => setConfirm(null)}
        >
          <Body>
            {confirm === 'clear'
              ? 'Remove personal selections, action progress, the saved personal workspace, and current demo progress. This cannot be undone and does not delete any data held by companies.'
              : 'Restore the fictional company set and clear its example action progress. Personal data will be kept.'}
          </Body>
          <Button
            label={confirm === 'clear' ? 'Confirm clear all app data' : 'Confirm reset demo'}
            variant="danger"
            onPress={() => {
              if (confirm === 'clear') {
                clearAll();
                router.replace('/');
              } else dispatch({ type: 'RESET_DEMO' });
              setConfirm(null);
            }}
          />
          <Button label="Cancel" onPress={() => setConfirm(null)} />
        </Panel>
      )}
    </View>
  );
}
