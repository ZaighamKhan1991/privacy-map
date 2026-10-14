import { View, Text } from 'react-native';
import { ImportCandidate, signalLabels } from '../lib/import/models';
import { inferHoldings } from '../lib/domain/holdings';
import { Button, Card, colors, Heading, Small } from './ui';
import HoldingsTable from './HoldingsTable';
import { CREDENTIAL_INFERENCE_CAPTION } from '../lib/presentation/holdings';
import {
  earlierClassifier,
  EARLIER_CLASSIFIER_CAPTION,
  inferenceSignals,
} from '../lib/import/inference';
import { router } from 'expo-router';

export function InferenceBadge({ records = false }: { records?: boolean }) {
  return (
    <View
      style={{
        alignSelf: 'flex-start',
        borderWidth: 1,
        borderColor: '#71609B',
        borderRadius: 5,
        padding: 8,
        backgroundColor: '#F1ECF8',
        maxWidth: '100%',
      }}
    >
      <Text style={{ color: '#53406F', fontSize: 13, fontWeight: '600' }}>
        {records ? 'Inferred from your records' : 'Inferred from your mail'}
      </Text>
    </View>
  );
}
export default function HoldingsCard({ candidate }: { candidate: ImportCandidate }) {
  const signals = candidate.signals ?? [candidate.signal];
  const credential = candidate.origin?.kind === 'PASSWORD_MANAGER';
  return (
    <Card testID="holdings-card" style={{ borderColor: colors.controlBorder }}>
      <Heading>Mail-based estimates</Heading>
      <Small>
        Observation: {candidate.domain} ·{' '}
        {credential
          ? 'your saved-login file'
          : candidate.origin
            ? 'Gmail headers'
            : 'your mail export'}{' '}
        · read {candidate.importedAt}. Patterns: {signals.map((s) => signalLabels[s]).join('; ')}.
      </Small>
      <HoldingsTable
        inferences={inferHoldings(inferenceSignals(candidate))}
        caption={credential ? CREDENTIAL_INFERENCE_CAPTION : undefined}
      />
      {earlierClassifier(candidate) && (
        <>
          <Small>{EARLIER_CLASSIFIER_CAPTION}</Small>
          <Button label="Re-import to refresh" onPress={() => router.push('/import')} />
        </>
      )}
      <Small>
        {credential
          ? 'Saved logins may be stale, shared, or belong to someone else. The file does not prove a current account or data holding.'
          : 'Forwarded, spoofed, shared-account, and older mail can make these estimates wrong.'}
      </Small>
    </Card>
  );
}
