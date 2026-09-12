import { useState } from 'react';
import { View } from 'react-native';
import { BREACH_DISCLAIMER, BREACH_SOURCE_URL, CompanyBreachCheck } from '../lib/domain/breaches';
import { Body, Button, Card, colors, Heading, Small, spacing } from './ui';
import { openReviewedUrl } from './EvidencePanel';
import DataTable, { DataRow } from './DataTable';

export function BreachAttribution({ date, compact = false }: { date: string; compact?: boolean }) {
  const [error, setError] = useState(false);
  return (
    <View style={{ gap: 8 }}>
      <Small>
        {compact
          ? `List retrieved ${date}. Newer or unlisted breaches missing. Trimmed metadata · CC BY 4.0.`
          : `Source: Have I Been Pwned · list retrieved ${date}. Newer breaches are not included; older unlisted breaches may also be missing. Metadata filtered and trimmed under CC BY 4.0.`}
      </Small>
      <Button
        label="Source: Have I Been Pwned ↗"
        variant="quiet"
        onPress={() => void openReviewedUrl(BREACH_SOURCE_URL).catch(() => setError(true))}
      />
      {error && <Body>Could not open the source. Visit haveibeenpwned.com yourself.</Body>}
    </View>
  );
}
export default function BreachCard({ check }: { check: CompanyBreachCheck }) {
  const rows: DataRow[] = check.sources.map(({ record }) => {
    const title = `${record.title}: ${record.isVerified ? 'reported data breach' : 'unverified breach report'}`;
    const details = (
      <View style={{ gap: spacing.sm }}>
        <Small>
          {record.dataClasses.length ? record.dataClasses.join(', ') : 'Not specified'}.
        </Small>
        {!record.isVerified && (
          <Small>
            HIBP marks this report unverified; the data may not have come from this website.
          </Small>
        )}
        <Small>{BREACH_DISCLAIMER}</Small>
      </View>
    );
    return {
      id: record.name,
      testID: 'breach-card',
      cells: [title, record.breachDate, details],
      compactCells: [`${title} · ${record.breachDate}`, details],
    };
  });
  if (!rows.length)
    rows.push({
      id: 'not-found',
      cells: [
        check.domain,
        'Not found in this check',
        `${check.listSize} public records; no exact domain match. This does not establish that no breach occurred. ${BREACH_DISCLAIMER}`,
      ],
      compactCells: [
        <View key="not-found" style={{ gap: spacing.sm }}>
          <Small>{check.domain}</Small>
          <Small>Not found in this check</Small>
        </View>,
        `${check.listSize} public records; no exact domain match. This does not establish that no breach occurred. ${BREACH_DISCLAIMER}`,
      ],
    });
  return (
    <Card style={{ borderColor: colors.controlBorder }} testID="company-breach-check">
      <Heading>Company breach history</Heading>
      <DataTable
        testID="breach-table"
        caption={
          <View style={{ gap: spacing.sm }}>
            <BreachAttribution date={check.assessment.checkedAt!} />
            {!!check.sources.length && (
              <Small>
                {check.domain} · Dates describe incidents, not discovery or publication. Domain
                ownership and your relationship at those dates are unverified.
              </Small>
            )}
          </View>
        }
        columns={
          check.sources.length
            ? ['Breach', 'Incident date', 'Reported exposed data / limitations']
            : ['Domain', 'Result', 'Check scope / limitations']
        }
        compactColumns={
          check.sources.length
            ? ['Breach · Incident date', 'Reported exposed data / limitations']
            : ['Domain · Result', 'Check scope / limitations']
        }
        rows={rows}
      />
    </Card>
  );
}
