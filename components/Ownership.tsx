import { useState } from 'react';
import { router } from 'expo-router';
import { View } from 'react-native';
import { WorkspaceCompany } from '../lib/domain/models';
import { ownershipGroups, reviewedOwner, OWNER_UNKNOWN } from '../lib/domain/ownership';
import { openReviewedUrl } from './EvidencePanel';
import { Body, Button, Card, Heading, Small, styles } from './ui';

export function OwnershipLine({ company }: { company: WorkspaceCompany }) {
  const owner = reviewedOwner(company);
  const [error, setError] = useState('');
  return (
    <View style={{ gap: 8 }} testID="ownership-line">
      <Body>{owner ? `${company.name} is owned by ${owner.parent}.` : OWNER_UNKNOWN}</Body>
      {owner && (
        <>
          <Small>
            Corporate structure only; no data sharing is implied. Reviewed {owner.reviewedAt}.{' '}
            {owner.limitation}
          </Small>
          <Button
            label="Ownership source ↗"
            variant="quiet"
            onPress={() =>
              void openReviewedUrl(owner.sourceUrl).catch(() =>
                setError('The ownership source could not be opened.'),
              )
            }
          />
        </>
      )}
      <View aria-live="polite" aria-atomic>
        {error ? <Small>{error}</Small> : null}
      </View>
    </View>
  );
}
export default function OwnershipGroups({ companies }: { companies: WorkspaceCompany[] }) {
  return (
    <View style={styles.stack} testID="ownership-groups">
      <Heading>Reviewed ownership</Heading>
      <Body>
        Double rules label corporate structure: “is owned by.” These are separate from your evidence
        lines and say nothing about your data moving between companies.
      </Body>
      {ownershipGroups(companies).map((group) => (
        <Card key={group.owner}>
          <Heading>{group.owner}</Heading>
          {group.members.map((c) => (
            <View key={c.id} style={{ gap: 8 }}>
              <Button
                label={`Inspect ownership for ${c.name}`}
                onPress={() => router.push(`/company/${c.id}`)}
              />
              {group.owner !== OWNER_UNKNOWN && (
                <View
                  style={{
                    borderTopWidth: 2,
                    borderBottomWidth: 2,
                    borderColor: '#765615',
                    paddingVertical: 6,
                  }}
                >
                  <Small>
                    {c.name} ══ is owned by ══ {group.owner}
                  </Small>
                </View>
              )}
              {group.owner === OWNER_UNKNOWN && (
                <Small>No reviewed ownership claim for {c.name}.</Small>
              )}
            </View>
          ))}
        </Card>
      ))}
    </View>
  );
}
