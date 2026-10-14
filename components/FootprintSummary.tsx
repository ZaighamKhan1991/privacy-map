import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { useWorkspace } from '../lib/workspace-context';
import { retrievedAt } from '../lib/data/breaches';
import { PUBLIC_RECORD_CAPTION, publicSummary } from '../lib/presentation/public-summary';
import IncidentTable from './IncidentTable';
import { BreachAttribution } from './BreachCard';
import { Body, Button, Card, Heading, Small, styles } from './ui';

export default function FootprintSummary({ wide }: { wide: boolean }) {
  const { workspace, companies, data, breachChecks } = useWorkspace();
  const summary = publicSummary(workspace, companies, data, breachChecks);
  const [offset, setOffset] = useState(0);
  const pageSize = 3;
  const start = Math.min(
    offset,
    Math.max(0, Math.ceil(summary.incidents.length / pageSize) - 1) * pageSize,
  );
  const incidents = summary.incidents.slice(start, start + pageSize);
  return (
    <View testID="footprint-summary" style={styles.stack}>
      <Body>{summary.framing}</Body>
      <Heading level={1}>What the public record says</Heading>
      <Card style={{ flex: wide ? 1.2 : undefined }}>
        <Heading>{summary.heading}</Heading>
        <Body>{summary.breach}</Body>
        {incidents.length ? (
          <IncidentTable incidents={incidents} date={retrievedAt} />
        ) : (
          <>
            <Small>
              No exact-domain reports in this snapshot. This does not establish that no breach
              occurred. Your inclusion is unknown; your address was not checked.
            </Small>
            <BreachAttribution date={retrievedAt} compact />
          </>
        )}
        {summary.incidents.length > pageSize && (
          <>
            <Small>
              Reports {start + 1}–{start + incidents.length} of {summary.incidents.length}
            </Small>
            <View style={styles.row}>
              <Button
                label="Previous reports"
                disabled={start === 0}
                onPress={() => setOffset(start - pageSize)}
              />
              <Button
                label="Next reports"
                disabled={start + pageSize >= summary.incidents.length}
                onPress={() => setOffset(start + pageSize)}
              />
            </View>
          </>
        )}
        <Body>{summary.policies}</Body>
        {!!summary.incidents.length && (
          <Button
            label="Requests for breach-listed companies"
            variant="quiet"
            onPress={() => router.push('/actions?scope=breach')}
          />
        )}
        <Body>{summary.requests}</Body>
        <Small>{summary.provenance}</Small>
        <Small>{PUBLIC_RECORD_CAPTION}</Small>
        <Button
          variant="primary"
          label={
            summary.selected.length ? 'Ask companies what they hold' : 'Find companies in your mail'
          }
          onPress={() =>
            router.push(summary.selected.length ? '/actions?scope=requests' : '/import')
          }
        />
      </Card>
    </View>
  );
}
