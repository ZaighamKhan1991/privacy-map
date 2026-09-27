import React, { useState } from 'react';
import { Linking, Platform, Text, View } from 'react-native';
import { Evidence, HttpsUrlSchema } from '../lib/domain/models';
import Panel from './Panel';
import { observationLabel } from '../lib/import/workspace';
import { Badge, Body, Button, Card, Heading, Small, styles } from './ui';

export async function openReviewedUrl(url: string): Promise<'OPEN_REQUESTED'> {
  HttpsUrlSchema.parse(url);
  if (Platform.OS === 'web') {
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    anchor.referrerPolicy = 'no-referrer';
    anchor.click();
  } else await Linking.openURL(url);
  // Secure cross-origin navigation exposes no reliable page-loaded confirmation.
  return 'OPEN_REQUESTED';
}
export function EvidenceContent({ evidence: e }: { evidence: Evidence }) {
  const [error, setError] = useState('');
  const [sampleOpen, setSampleOpen] = useState(false);
  return (
    <View style={styles.stack}>
      <Badge demo={e.isDemo}>
        {e.isDemo
          ? 'Demo — fictional data'
          : e.scope === 'GENERAL_POLICY'
            ? 'General policy · not personal evidence'
            : e.sourceKind === 'OBSERVED'
              ? observationLabel(e)
              : e.id.startsWith('self-audit-')
                ? 'Reported by you · not verified'
                : 'Added by you'}
      </Badge>
      <Heading level={3}>Claim</Heading>
      <Body>{e.claim}</Body>
      <View style={styles.row}>
        <Badge>{e.sourceKind.replaceAll('_', ' ')}</Badge>
        <Badge>{e.scope.replaceAll('_', ' ')}</Badge>
      </View>
      <Card>
        <Small>SUPPORTING EXCERPT{e.isDemo ? ' · EXAMPLE' : ''}</Small>
        <Body>{e.excerpt ? `“${e.excerpt}”` : 'No supporting excerpt available.'}</Body>
        <Small>{e.sourceTitle}</Small>
      </Card>
      <Body>
        Product: {e.product}
        {'\n'}Region: {e.region}
      </Body>
      {e.conditions && <Body>Conditions: {e.conditions}</Body>}
      <Small>
        {e.isDemo ? 'Example review' : 'Reviewed'}: {e.reviewedAt ?? 'Unknown'}
        {'\n'}
        {e.isDemo ? 'Example retrieval' : 'Retrieved'}: {e.retrievedAt ?? 'Unknown'}
        {'\n'}Source publication date: {e.publishedAt ?? 'Unknown'}
      </Small>
      <Body>
        Claim strength: {e.confidence.toLowerCase()}. {e.rationale}
      </Body>
      <Heading level={3}>Limitations</Heading>
      <Body muted>{e.limitations}</Body>
      {e.url ? (
        <>
          <Text style={styles.small}>{e.url}</Text>
          <Button
            label={e.isDemo ? 'Read local sample source' : 'Open official source ↗'}
            icon="external"
            onPress={() =>
              e.isDemo
                ? setSampleOpen(!sampleOpen)
                : void openReviewedUrl(e.url!).catch(() =>
                    setError('The source could not be opened. Please try again.'),
                  )
            }
          />
          {e.isDemo && sampleOpen && (
            <Card>
              <Heading level={3}>Local fictional source</Heading>
              <Body>{e.excerpt}</Body>
              <Small>
                The .example address identifies an invented source. No website is contacted.
              </Small>
            </Card>
          )}
        </>
      ) : (
        <Small>No reviewed external source is available.</Small>
      )}
      {error && <Body>{error}</Body>}
    </View>
  );
}
export default function EvidencePanel({
  evidence,
  onClose,
}: {
  evidence: Evidence;
  onClose: () => void;
}) {
  return (
    <Panel title="Evidence" onClose={onClose}>
      <EvidenceContent evidence={evidence} />
    </Panel>
  );
}
