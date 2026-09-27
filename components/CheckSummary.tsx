import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { useWorkspace } from '../lib/workspace-context';
import { workspaceChecks } from '../lib/domain/checks';
import { Button, Heading, Small, styles } from './ui';

export default function CheckSummary() {
  const { workspace } = useWorkspace();
  const [expanded, setExpanded] = useState(false);
  const checks = workspaceChecks(workspace.checks, workspace.auditReports);
  const unrun = checks.filter((c) => c.state === 'NOT_RUN');
  const reported = checks.filter((c) => c.state === 'USER_REPORTED').length;
  return (
    <View style={styles.stack} testID="check-summary">
      <Heading>{checks.filter((c) => c.state === 'RUN').length} of 13 checks run</Heading>
      <Small>Each check covers a limited source.</Small>
      {!!reported && (
        <Small>{reported} separately self-reported. The app did not perform those checks.</Small>
      )}
      <View style={styles.row}>
        <Button
          label={expanded ? 'Hide unrun checks' : `Show ${unrun.length} unrun checks`}
          selected={expanded}
          onPress={() => setExpanded(!expanded)}
        />
        <Button label="Review all checks" onPress={() => router.push('/checks')} />
      </View>
      {expanded &&
        unrun.map((c) => (
          <Button
            key={c.id}
            label={c.label}
            variant="quiet"
            onPress={() => router.push(`/checks?kind=${c.id}`)}
          />
        ))}
    </View>
  );
}
