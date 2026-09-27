import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { useWorkspace } from '../lib/workspace-context';
import { HoldingSchema, holdingLabels, inferHoldings } from '../lib/domain/holdings';
import { shortHoldingBasis, RECORDS_INFERENCE_CAPTION } from '../lib/presentation/holdings';
import { retrievedAt } from '../lib/data/breaches';
import { BreachAttribution } from './BreachCard';
import { Confidence, INFERENCE_CAPTION } from './HoldingsTable';
import DataTable, { DataRow } from './DataTable';
import { Body, Button, Card, colors, Heading, Small, spacing, styles } from './ui';

export default function FootprintSummary({ wide }: { wide: boolean }) {
  const { workspace, companies, data, breachChecks } = useWorkspace();
  const selected = companies.filter((c) => workspace.companyIds.includes(c.id));
  const candidates = Object.values(workspace.imports?.confirmed ?? {});
  const records = candidates.some((c) => c.origin?.kind === 'PASSWORD_MANAGER');
  const unreviewed = selected.filter(
    (c) => !data.facts.some((f) => f.companyId === c.id && f.value !== 'Unknown'),
  ).length;
  const verified = Object.values(breachChecks).filter((c) =>
    c.sources.some((s) => s.record.isVerified),
  ).length;
  const reported = Object.values(breachChecks).filter((c) => c.sources.length).length;
  const inferred = candidates.flatMap((c) => inferHoldings(c.signals ?? [c.signal]));
  const companyHoldings = candidates.map((c) => inferHoldings(c.signals ?? [c.signal]));
  const summary = [
    ['POSTAL_ADDRESS', 'a postal address'],
    ['BILLING', 'billing details'],
    ['ACCOUNT', 'account details'],
    ['EMAIL', 'an email address only'],
  ]
    .map(([holding, label]) => {
      const count = companyHoldings.filter(
        (items) =>
          items.some((item) => item.holding === holding) &&
          (holding !== 'EMAIL' || items.length === 1),
      ).length;
      return `${count} ${count === 1 ? 'company' : 'companies'} may hold ${label}`;
    })
    .join(' · ');
  const rows: DataRow[] = HoldingSchema.options
    .filter((holding) => inferred.some((i) => i.holding === holding))
    .map((holding) => {
      const values = inferred.filter((i) => i.holding === holding);
      const likely = values.filter((i) => i.confidence === 'LIKELY').length;
      const possible = values.length - likely;
      const counts = [likely ? `${likely} Likely` : '', possible ? `${possible} Possible` : '']
        .filter(Boolean)
        .join(' · ');
      const label = `${possible ? 'May hold' : 'Likely holds'}: ${holdingLabels[holding]}`;
      const why = [...new Set(values.map(shortHoldingBasis))].join('; ');
      const confidence = <Confidence>{counts}</Confidence>;
      return {
        id: holding,
        testID: 'holding-inference',
        cells: [label, confidence, why],
        compactCells: [
          <View key={holding} style={{ gap: spacing.sm }}>
            <Text style={[styles.small, { color: colors.ink }]}>{label}</Text>
            {confidence}
          </View>,
          why,
        ],
      };
    });
  return (
    <Card
      testID="footprint-summary"
      style={{ flex: wide ? 1.2 : undefined, borderColor: colors.controlBorder }}
    >
      <Heading>What remains unknown</Heading>
      <Body>
        Holdings unverified. {unreviewed}/{selected.length}{' '}
        {selected.length === 1
          ? 'company lacks a reviewed policy'
          : 'companies lack reviewed policies'}
        ; {selected.length - candidates.length} lack {records ? 'import' : 'mail'} evidence.
      </Body>
      <Heading level={3}>
        {candidates.length} confirmed {records ? 'import' : 'mail'}{' '}
        {candidates.length === 1 ? 'company' : 'companies'}
      </Heading>
      <Small>Unconfirmed and unread records excluded.</Small>
      <Body>What your records suggest: {summary}.</Body>
      {!!rows.length && (
        <DataTable
          testID="holdings-table"
          caption={records ? RECORDS_INFERENCE_CAPTION : INFERENCE_CAPTION}
          columns={['May hold', 'Companies · Confidence', 'Why']}
          compactColumns={['May hold · Companies · Confidence', 'Why']}
          rows={rows}
        />
      )}
      <Body>
        Company breach matches: {verified} verified · {reported - verified} unverified-only ·{' '}
        {selected.length - reported} no exact match. Your inclusion is unknown; address not checked.
      </Body>
      <BreachAttribution date={retrievedAt} compact />
      <Small>Personal privacy score: Not assessed.</Small>
      <Button
        variant="primary"
        label={
          reported
            ? `Prepare data requests for ${reported} ${reported === 1 ? 'company' : 'companies'} with breach reports`
            : selected.length
              ? 'Prepare a data request'
              : 'Find companies in your mail'
        }
        onPress={() =>
          router.push(
            reported
              ? '/actions?scope=breach'
              : selected.length
                ? '/actions?scope=requests'
                : '/import',
          )
        }
      />
    </Card>
  );
}
