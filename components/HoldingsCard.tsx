import { View, Text } from 'react-native';
import { ImportCandidate, signalLabels } from '../lib/import/models';
import { inferHoldings } from '../lib/domain/holdings';
import { Card, colors, Heading, Small } from './ui';
import HoldingsTable from './HoldingsTable';

export function InferenceBadge() {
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
        Inferred from your mail
      </Text>
    </View>
  );
}
export default function HoldingsCard({ candidate }: { candidate: ImportCandidate }) {
  const signals = candidate.signals ?? [candidate.signal];
  return (
    <Card testID="holdings-card" style={{ borderColor: colors.controlBorder }}>
      <Heading>What they likely hold</Heading>
      <Small>
        Observation: {candidate.domain} · {candidate.origin ? 'Gmail headers' : 'your mail export'}{' '}
        · read {candidate.importedAt}. Patterns: {signals.map((s) => signalLabels[s]).join('; ')}.
      </Small>
      <HoldingsTable inferences={inferHoldings(signals)} />
      <Small>
        Forwarded, spoofed, shared-account, and older mail can make these estimates wrong.
      </Small>
    </Card>
  );
}
