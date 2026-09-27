import { useState } from 'react';
import { router } from 'expo-router';
import { Text, useWindowDimensions, View } from 'react-native';
import { useWorkspace } from '../lib/workspace-context';
import { calculateScore } from '../lib/domain/scoring';
import { workspaceCounts } from '../lib/domain/workspace';
import { Badge, Body, Button, Card, colors, Heading, Icon, Small, styles } from '../components/ui';
import ActionCard from '../components/ActionCard';
import Panel from '../components/Panel';
import EvidencePanel from '../components/EvidencePanel';
import FootprintSummary from '../components/FootprintSummary';
import CheckSummary from '../components/CheckSummary';

export default function Overview() {
  const { data, mode, workspace } = useWorkspace();
  const wide = useWindowDimensions().width > 800;
  const [panel, setPanel] = useState<'score' | 'brokers' | null>(null);
  const [evidenceId, setEvidenceId] = useState<string | null>(null);
  const counts = workspaceCounts(workspace, data);
  const score = calculateScore(mode, data);
  const aiScore = calculateScore(mode, data, 'ai');
  const nextActions = data.actions
    .filter(
      (a) => workspace.companyIds.includes(a.companyId) && workspace.progress[a.id] !== 'DONE',
    )
    .slice(0, 3);
  const brokers = data.assessments.filter((a) => a.kind === 'BROKER' && a.outcome === 'FOUND');
  if (mode === 'personal')
    return (
      <View style={styles.stack}>
        <Heading level={1}>Your privacy overview</Heading>
        <FootprintSummary wide={false} />
        <CheckSummary />
        <View style={styles.row}>
          <Button label="Import mail export" onPress={() => router.push('/import')} />
          <Button label="Explore map" onPress={() => router.push('/map')} />
          <Button label="View companies" onPress={() => router.push('/map?view=list')} />
          <Button label="View AI Privacy" variant="quiet" onPress={() => router.push('/ai')} />
        </View>
        <Small>AI · Brokers · Personal breach inclusion: Not checked</Small>
      </View>
    );
  return (
    <View style={styles.stack}>
      <Text style={styles.eyebrow}>
        {mode === 'demo' ? 'The example workspace' : 'Your workspace'}
      </Text>
      <Heading level={1}>A clearer picture. A useful next step.</Heading>
      <Body muted>
        {mode === 'demo'
          ? 'Explore this fictional footprint, follow its evidence, and practice taking action.'
          : `You have added ${counts.companies} ${counts.companies === 1 ? 'company' : 'companies'}. Review mail clues, possible holdings, public company breach history, and your next request below.`}
      </Body>
      <View style={{ flexDirection: wide ? 'row' : 'column', gap: 20 }}>
        <Card style={{ flex: wide ? 1.2 : undefined, backgroundColor: '#EDF2E9' }}>
          <Small>{mode === 'demo' ? 'SAMPLE PRIVACY SCORE' : 'PRIVACY SCORE'}</Small>
          <Text
            style={{
              fontSize: mode === 'demo' ? 60 : 34,
              lineHeight: mode === 'demo' ? 70 : 44,
              color: colors.ink,
              fontWeight: '600',
              letterSpacing: -1.5,
            }}
          >
            {score.score ?? 'Not assessed'}
            {score.score !== null && (
              <Text style={{ fontSize: 20, color: colors.muted }}> / 100</Text>
            )}
          </Text>
          <Body>
            {mode === 'demo'
              ? 'A sample calculation, with gaps.'
              : 'Start with what you can review.'}
          </Body>
          <Small>
            {score.coverage.label}.{' '}
            {mode === 'demo'
              ? 'Higher means less observed exposure in the sample. No safety rating is implied.'
              : 'Adding companies does not measure your privacy.'}
          </Small>
          {mode === 'demo' && (
            <Button
              label="How this sample is calculated"
              variant="quiet"
              onPress={() => setPanel('score')}
            />
          )}
        </Card>
        <Card style={{ flex: wide ? 1 : undefined }}>
          <View style={styles.row}>
            <Icon name="map" />
            <Heading>Your company map</Heading>
          </View>
          <Text style={{ fontSize: 40, color: colors.ink, fontWeight: '600' }}>
            {counts.companies}
            <Text style={{ fontSize: 16, color: colors.muted }}> companies</Text>
          </Text>
          <Body muted>
            {counts.reviewedPolicies} with{' '}
            {mode === 'demo' ? 'example policy information' : 'selected reviewed policy facts'}.
          </Body>
          <Small>
            {counts.done} of {counts.actions} actions marked done by you
            {mode === 'demo' ? ' · Example progress' : ''}
          </Small>
          <View style={styles.row}>
            <Button
              label="Explore map"
              variant="primary"
              icon="arrow"
              onPress={() => router.push('/map')}
            />
            <Button label="View companies" onPress={() => router.push('/map?view=list')} />
          </View>
        </Card>
      </View>
      <Card>
        <View style={[styles.row, { justifyContent: 'space-between' }]}>
          <View style={styles.row}>
            <Icon name="spark" />
            <Heading>AI Privacy</Heading>
          </View>
          <Badge demo={mode === 'demo'}>
            {mode === 'demo'
              ? `Sample score · ${aiScore.score ?? 'Not assessed'}${aiScore.score !== null ? ' / 100' : ''}`
              : 'Not checked'}
          </Badge>
        </View>
        <Body muted>
          {mode === 'demo'
            ? 'See which facts a fictional AI-assisted search surfaced, and which claims could not be confirmed.'
            : 'AI exposure has not been checked. A future scan would require your explicit consent and sources you can inspect.'}
        </Body>
        <Button
          label="View AI Privacy"
          variant="quiet"
          icon="arrow"
          onPress={() => router.push('/ai')}
        />
      </Card>
      <View style={styles.row}>
        {mode === 'demo' ? (
          <Button
            label={`${brokers.length} sample broker listings · View evidence`}
            onPress={() => setPanel('brokers')}
          />
        ) : (
          <Badge>Brokers · Not checked</Badge>
        )}
        <Badge>
          {mode === 'demo' ? 'Breaches · Not checked' : 'Personal breach inclusion · Not checked'}
        </Badge>
      </View>
      {mode === 'demo' && (
        <>
          <View style={[styles.row, { justifyContent: 'space-between' }]}>
            <Heading>Small steps, on your terms</Heading>
            <Button label="All actions" variant="quiet" onPress={() => router.push('/actions')} />
          </View>
          <Small>
            Progress records your choices. It does not verify deletion or change an exposure score.
          </Small>
          {nextActions.map((action) => (
            <ActionCard key={action.id} action={action} />
          ))}
          {!nextActions.length && (
            <Card>
              <Heading>
                {counts.companies
                  ? 'No outstanding tasks in this view'
                  : 'Your workspace is ready to begin'}
              </Heading>
              <Body muted>
                {counts.companies
                  ? 'Some discovered domains have no reviewed actions yet. You can inspect each company from your map; no exposure result has changed.'
                  : 'Add a company to get a policy summary and a practical review step.'}
              </Body>
              <Button
                label={counts.companies ? 'Review completed actions' : 'Add companies'}
                onPress={() => router.push(counts.companies ? '/actions' : '/setup')}
              />
            </Card>
          )}
        </>
      )}
      {panel === 'score' && (
        <Panel title="Sample score calculation" onClose={() => setPanel(null)}>
          <Badge demo>Demo — fictional data</Badge>
          <Body>{score.explanation}</Body>
          <Small>
            Version {score.calculationVersion} · {score.coverage.label}
          </Small>
          {score.deductions.map((d) => (
            <Card key={d.category}>
              <Heading level={3}>
                {d.category}: −{d.points}
              </Heading>
              <Body>{d.explanation}</Body>
            </Card>
          ))}
          <Body>
            100 − {score.deductions.reduce((sum, d) => sum + d.points, 0)} = {score.score}. Action
            completion and company removal never improve this score.
          </Body>
        </Panel>
      )}
      {panel === 'brokers' && (
        <Panel title="Sample broker listings" onClose={() => setPanel(null)}>
          <Badge demo>Demo — fictional data</Badge>
          <Body>
            No broker has been scanned. These fictional listings do not establish a transfer from
            another company.
          </Body>
          {brokers.map((a) => (
            <Card key={a.id}>
              <Heading level={3}>{a.category}</Heading>
              <Body>{a.explanation}</Body>
              <Small>Example check date: {a.checkedAt}</Small>
              <Button
                label="View evidence"
                onPress={() => {
                  setPanel(null);
                  setEvidenceId(a.evidenceId);
                }}
              />
            </Card>
          ))}
        </Panel>
      )}
      {evidenceId && (
        <EvidencePanel
          evidence={data.evidence.find((e) => e.id === evidenceId)!}
          onClose={() => setEvidenceId(null)}
        />
      )}
    </View>
  );
}
