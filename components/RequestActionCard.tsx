import { useState } from 'react';
import { Linking, Platform, Text, View } from 'react-native';
import { RequestAction, requestMailto, requestText } from '../lib/domain/requests';
import { ActionStatus, actionLabels } from '../lib/domain/models';
import { useWorkspace } from '../lib/workspace-context';
import { Body, Button, Card, Heading, Small, styles } from './ui';
import Panel from './Panel';

export default function RequestActionCard({ action }: { action: RequestAction }) {
  const { workspace, dispatch, mode } = useWorkspace();
  const [open, setOpen] = useState(false);
  const [notice, setNotice] = useState('');
  const status = workspace.progress[action.id] ?? 'NOT_STARTED';
  const text = requestText(action);
  const change = (next: ActionStatus) =>
    dispatch({ type: 'ACTION', mode, actionId: action.id, status: next });
  async function copy() {
    try {
      if (Platform.OS !== 'web' || !navigator.clipboard?.writeText) throw new Error();
      await navigator.clipboard.writeText(`Subject: ${text.subject}\n\n${text.body}`);
      setNotice(
        'Request template copied. Fill the placeholders in your own editor or mail app. Nothing was sent.',
      );
    } catch {
      setNotice('Could not copy. Select the template text below and copy it yourself.');
    }
  }
  async function draft() {
    try {
      const url = requestMailto(action);
      if (Platform.OS === 'web') {
        const anchor = document.createElement('a');
        anchor.href = url;
        anchor.target = '_blank';
        anchor.rel = 'noopener noreferrer';
        anchor.referrerPolicy = 'no-referrer';
        anchor.click();
      } else await Linking.openURL(url);
      change('OPEN_REQUESTED');
      setNotice(
        'Opening requested in your mail app; opening is not verified. Check the recipient and fill the placeholders there before deciding whether to send.',
      );
    } catch {
      setNotice('Could not request an email draft. Copy the text and open your mail app yourself.');
    }
  }
  return (
    <Card testID={`request-action-${action.id}`}>
      <Small>{action.companyName} · Generated request template</Small>
      <Heading level={3}>{action.title}</Heading>
      <Body>{actionLabels[status]}</Body>
      <Small>
        Generic starting text, separate from reviewed company controls. Availability and exceptions
        depend on the company, your location, and applicable law.
      </Small>
      <View style={styles.row}>
        <Button
          label={`Prepare ${action.requestKind === 'ACCESS' ? 'data' : 'deletion'} request for ${action.companyName}`}
          onPress={() => setOpen(true)}
        />
        <Button
          label={status === 'DONE' ? 'Reopen task' : 'Mark done'}
          onPress={() => change(status === 'DONE' ? 'NOT_STARTED' : 'DONE')}
        />
        {status === 'OPEN_REQUESTED' && (
          <Button label="Undo opening request" onPress={() => change('NOT_STARTED')} />
        )}
      </View>
      {open && (
        <Panel title={`${action.title} · ${action.companyName}`} onClose={() => setOpen(false)}>
          <Body>Generated template · not a reviewed company contact or control.</Body>
          <Body>
            {text.recipient} is a common convention, not a verified contact. Check their privacy
            policy for the correct address using the service’s app or a bookmark you trust.
          </Body>
          <Body>
            Fill placeholders in your own editor or mail app. Privacy Map never asks for your
            identity details and never sends the request.
          </Body>
          {action.requestKind === 'DELETE' && (
            <Body>
              Deletion can close an account or remove purchases and saved content; review the
              request before sending.
            </Body>
          )}
          <Text selectable style={styles.body}>{`Subject: ${text.subject}\n\n${text.body}`}</Text>
          <Button label="Copy request text" onPress={() => void copy()} />
          <Button label="Open email draft to suggested address ↗" onPress={() => void draft()} />
          <View role={notice ? 'status' : undefined} aria-live="polite" aria-atomic>
            {notice ? <Body>{notice}</Body> : null}
          </View>
          <Small>
            Opening or copying is not completion. Marking done is self-reported; it does not prove
            delivery or deletion or change any findings.
          </Small>
        </Panel>
      )}
    </Card>
  );
}
