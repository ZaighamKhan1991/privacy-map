import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { useWorkspace } from '../lib/workspace-context';
import { workspaceChecks } from '../lib/domain/checks';
import { Body, Button, Card, Heading, Small, styles } from '../components/ui';
import CheckSummary from '../components/CheckSummary';

export default function Checks() {
  const { mode, workspace } = useWorkspace();
  const { kind } = useLocalSearchParams<{ kind?: string }>();
  const checks = workspaceChecks(
    mode === 'personal' ? workspace.checks : [],
    mode === 'personal' ? workspace.auditReports : [],
  );
  const shown = kind ? checks.filter((c) => c.id === kind) : checks;
  return (
    <View style={styles.stack}>
      <Heading level={1}>Your checks</Heading>
      <Body>
        {mode === 'demo'
          ? 'Switch to personal mode to use your own sources. Demo checks stay fictional.'
          : 'Results describe only the source and scope inspected.'}
      </Body>
      {mode === 'personal' && !kind && <CheckSummary />}
      {kind && <Button label="Show all checks" onPress={() => router.replace('/checks')} />}
      {!shown.length && <Body>That check is not in this registry.</Body>}
      {shown.map((check) => (
        <Card key={check.id}>
          <Heading>{check.label}</Heading>
          <Small>
            {check.state === 'RUN'
              ? `Run · ${check.runAt}`
              : check.state === 'USER_REPORTED'
                ? `Reported by you · ${check.report?.reportedAt}`
                : 'Not run'}
          </Small>
          <Body>{check.description}</Body>
          {mode === 'personal' &&
          ['FILE_IMPORT', 'GMAIL_READ', 'PASSWORD_MANAGER'].includes(check.id) ? (
            <Button
              label={`Open ${check.label.toLowerCase()}`}
              onPress={() =>
                router.push(
                  check.id === 'GMAIL_READ'
                    ? '/import?source=gmail'
                    : check.id === 'PASSWORD_MANAGER'
                      ? '/import?source=passwords'
                      : '/import',
                )
              }
            />
          ) : mode === 'personal' &&
            ['AD_PROFILE', 'OFF_PLATFORM_ACTIVITY', 'OAUTH_GRANTS'].includes(check.id) ? (
            <Button
              label={`Review ${check.label.toLowerCase()}`}
              onPress={() => router.push(`/self-audit?kind=${check.id}`)}
            />
          ) : check.id === 'BREACH_CATALOG' ? (
            <Small>
              Runs locally when a personal company is selected. The run date is the bundled list’s
              retrieval date, not a live lookup. Your inclusion is not checked.
            </Small>
          ) : (
            <Small>
              Not performed by this app yet. Opening instructions or marking a request done does not
              complete this check.
            </Small>
          )}
        </Card>
      ))}
    </View>
  );
}
