import React, { useState } from 'react';
import { View } from 'react-native';
import { ActionStatus, PrivacyAction, actionLabels } from '../lib/domain/models';
import { useWorkspace } from '../lib/workspace-context';
import { Badge, Body, Button, Card, Heading, Small, styles } from './ui';
import Panel from './Panel';
import EvidencePanel, { openReviewedUrl } from './EvidencePanel';

export default function ActionCard({ action }: { action: PrivacyAction }) {
  const { workspace, mode, dispatch, data } = useWorkspace();
  const [panel, setPanel] = useState<'instructions' | 'evidence' | null>(null);
  const [error, setError] = useState('');
  const status = workspace.progress[action.id] ?? 'NOT_STARTED';
  const source = data.evidence.find((e) => e.id === action.evidenceId)!;
  const change = (next: ActionStatus) =>
    dispatch({ type: 'ACTION', mode, actionId: action.id, status: next });
  function openInstructions() {
    setPanel('instructions');
    if (!action.url) change('OPENED');
  }
  return (
    <Card>
      <View style={[styles.row, { justifyContent: 'space-between' }]}>
        <Small>
          {data.companies.find((c) => c.id === action.companyId)?.name}
          {action.isDemo ? ' · Example action' : ' · Your task'}
        </Small>
        <Badge>
          {status === 'OPENED' && action.url ? actionLabels.OPEN_REQUESTED : actionLabels[status]}
        </Badge>
      </View>
      <Heading level={3}>{action.title}</Heading>
      <Body muted>{action.description}</Body>
      <Small>
        {action.isDemo || !action.url
          ? 'Opens local instructions.'
          : 'Requests a separate tab for the official control. May require sign-in or be blocked by your browser.'}
      </Small>
      <View style={styles.row}>
        <Button label="Open instructions" onPress={openInstructions} />
        <Button
          label={status === 'DONE' ? 'Reopen task' : 'Mark done'}
          onPress={() => change(status === 'DONE' ? 'NOT_STARTED' : 'DONE')}
        />
        {(status === 'OPENED' || status === 'OPEN_REQUESTED') && (
          <Button
            label={action.url ? 'Undo opening request' : 'Undo opened'}
            variant="quiet"
            onPress={() => change('NOT_STARTED')}
          />
        )}
        <Button label="View evidence" variant="quiet" onPress={() => setPanel('evidence')} />
      </View>
      {panel === 'instructions' && (
        <Panel title={action.title} onClose={() => setPanel(null)}>
          <Badge demo={action.isDemo}>
            {action.isDemo ? 'Demo — fictional data' : 'Your action · self-reported progress'}
          </Badge>
          <Body>{action.description}</Body>
          {action.instructions.map((step, index) => (
            <Body key={step}>
              {index + 1}. {step}
            </Body>
          ))}
          {action.url && (
            <>
              <Small>Destination: {action.url}</Small>
              <Button
                label="Open official privacy control ↗"
                icon="external"
                variant="primary"
                onPress={() =>
                  void openReviewedUrl(action.url!)
                    .then(change)
                    .catch(() => setError('Could not open the control. Please try again.'))
                }
              />
            </>
          )}
          <Body muted>
            Opening a page is not completion. Marking this task done does not verify deletion,
            change exposure findings, or improve a score.
          </Body>
          {error && <Body>{error}</Body>}
          <Button
            label={status === 'DONE' ? 'Reopen task' : 'Mark done'}
            onPress={() => change(status === 'DONE' ? 'NOT_STARTED' : 'DONE')}
          />
        </Panel>
      )}
      {panel === 'evidence' && <EvidencePanel evidence={source} onClose={() => setPanel(null)} />}
    </Card>
  );
}
