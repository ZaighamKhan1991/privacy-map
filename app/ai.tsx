import { useState } from 'react';
import { router } from 'expo-router';
import { View, Text } from 'react-native';
import { useWorkspace } from '../lib/workspace-context';
import { assessmentLabels, Evidence } from '../lib/domain/models';
import { calculateScore, AI_WEIGHTS } from '../lib/domain/scoring';
import { Badge, Body, Button, Card, colors, Empty, Heading, Small, styles } from '../components/ui';
import EvidencePanel from '../components/EvidencePanel';

export default function AIPrivacy() {
  const { mode, data } = useWorkspace();
  const [evidence, setEvidence] = useState<Evidence | null>(null);
  const score = calculateScore(mode, data, 'ai');
  return (
    <View style={styles.stack}>
      <Button label="Back to overview" variant="quiet" onPress={() => router.push('/overview')} />
      <Heading level={1}>AI Privacy</Heading>
      {mode === 'personal' ? (
        <Empty title="AI exposure has not been checked">
          A future scan would ask for explicit consent, use identity matching, and show sources for
          each finding. You do not need to enter any identifying information in this version.
        </Empty>
      ) : (
        <>
          <Card>
            <Badge demo>Demo — fictional data</Badge>
            <Small>SAMPLE AI PRIVACY SCORE</Small>
            <Text style={{ color: colors.ink, fontSize: 42 }}>
              {score.score === null ? 'Not assessed' : `${score.score} / 100`}
            </Text>
            <Body>
              This example shows information discoverable through AI-assisted search. It does not
              establish what was used to train a model.
            </Body>
            <Small>
              {score.coverage.label}. Higher means less observed sample exposure. No real AI
              provider or person was queried.
            </Small>
            <Body muted>
              Start at 100; deduct employer {AI_WEIGHTS.employer}, city {AI_WEIGHTS.city}, education{' '}
              {AI_WEIGHTS.education}, email {AI_WEIGHTS.email}, and phone {AI_WEIGHTS.phone} only
              when supported and identity-matched in the scenario. Each category counts once across
              Sample AI systems A and B.
            </Body>
            <Small>
              Version {score.calculationVersion} · Deductions:{' '}
              {score.deductions.map((d) => `${d.category} −${d.points}`).join(', ')}. Unconfirmed
              claims are not counted. Incomplete checks remain visible below.
            </Small>
          </Card>
          {data.assessments
            .filter((a) => a.kind === 'AI')
            .map((a) => (
              <Card key={a.id}>
                <View style={[styles.row, { justifyContent: 'space-between' }]}>
                  <Heading>{a.category.charAt(0).toUpperCase() + a.category.slice(1)}</Heading>
                  <Badge demo>{assessmentLabels[a.outcome]}</Badge>
                </View>
                <Body>{a.explanation}</Body>
                <Small>
                  {a.system} · Example check date: {a.checkedAt ?? 'Unknown'}
                </Small>
                <Button
                  label="View evidence"
                  onPress={() => setEvidence(data.evidence.find((e) => e.id === a.evidenceId)!)}
                />
              </Card>
            ))}
        </>
      )}
      {evidence && <EvidencePanel evidence={evidence} onClose={() => setEvidence(null)} />}
    </View>
  );
}
