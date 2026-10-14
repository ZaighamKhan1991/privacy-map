import { View } from 'react-native';
import { BREACH_DISCLAIMER } from '../lib/domain/breaches';
import type { PublicIncident } from '../lib/presentation/public-summary';
import DataTable, { DataRow } from './DataTable';
import { BreachAttribution } from './BreachCard';
import { Small, spacing } from './ui';

export default function IncidentTable({
  incidents,
  date,
}: {
  incidents: PublicIncident[];
  date: string;
}) {
  return (
    <DataTable
      testID="overview-breach-table"
      caption={
        <View style={{ gap: spacing.sm }}>
          <Small>
            Public company breach reports · Exact-domain matches. Incident dates, not publication
            dates.
          </Small>
          <BreachAttribution date={date} compact />
        </View>
      }
      columns={['Company', 'Incident date', 'Reported exposed', 'Verified']}
      compactColumns={['Company · Incident date · Verified', 'Reported exposed']}
      rows={incidents.map(({ company, record }): DataRow => {
        const title = `${record.title}: ${record.isVerified ? 'reported company breach' : 'unverified breach report'}`;
        const verification = record.isVerified ? 'Yes · publisher-verified' : 'No · unverified';
        const identity = (
          <View style={{ gap: spacing.sm }}>
            <Small>{company.domain}</Small>
            <Small>{title}</Small>
          </View>
        );
        const detail = (
          <View style={{ gap: spacing.sm }}>
            <Small>{record.dataClasses.join(', ') || 'Not specified'}.</Small>
            {!record.isVerified && <Small>May not originate from this website.</Small>}
            <Small>{BREACH_DISCLAIMER}</Small>
          </View>
        );
        return {
          id: `${company.id}:${record.name}`,
          testID: 'overview-incident',
          cells: [identity, record.breachDate, detail, verification],
          compactCells: [
            <View key="identity" style={{ gap: spacing.sm }}>
              {identity}
              <Small>{record.breachDate}</Small>
              <Small>{verification}</Small>
            </View>,
            detail,
          ],
        };
      })}
    />
  );
}
