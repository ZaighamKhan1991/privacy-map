import { useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useWorkspace } from '../lib/workspace-context';
import { workspaceCounts } from '../lib/domain/workspace';
import { Body, Button, Empty, Filters, Heading, Small, styles } from '../components/ui';
import TaskCard from '../components/TaskCard';

export default function Actions() {
  const { data, workspace, actions: available, mode, breachChecks } = useWorkspace();
  const { scope } = useLocalSearchParams<{ scope?: string }>();
  const [filter, setFilter] = useState('To do');
  const [limit, setLimit] = useState(20);
  const counts = workspaceCounts(workspace, data);
  const actions = available.filter(
    (a) =>
      workspace.companyIds.includes(a.companyId) &&
      (mode === 'demo' ||
        !['breach', 'requests'].includes(scope ?? '') ||
        ('requestKind' in a &&
          a.requestKind === 'ACCESS' &&
          (scope !== 'breach' || breachChecks[a.companyId]?.sources.length))) &&
      (filter === 'All tasks' || (workspace.progress[a.id] === 'DONE') === (filter === 'Done')),
  );
  return (
    <View style={styles.stack}>
      <Heading level={1}>A few steps you can take.</Heading>
      <Body muted>
        Review a setting, read a policy, or record a choice. You decide what to change.
      </Body>
      <Small>
        {counts.done} of {counts.actions} marked done by you. Completion is self-reported; it does
        not prove deletion or reduce a score.
      </Small>
      <Filters
        label="Show actions"
        options={['To do', 'Done', 'All tasks']}
        value={filter}
        onChange={(value) => {
          setFilter(value);
          setLimit(20);
        }}
      />
      {mode === 'personal' && ['breach', 'requests'].includes(scope ?? '') && (
        <>
          <Body>
            {scope === 'breach'
              ? 'Data requests for companies with reports in the bundled breach list. Your inclusion is unknown.'
              : 'Data access requests to reduce uncertainty.'}
          </Body>
          <Button
            label="Show all company actions"
            onPress={() => router.setParams({ scope: undefined })}
          />
        </>
      )}
      {actions.slice(0, limit).map((action) => (
        <TaskCard key={action.id} action={action} />
      ))}
      {actions.length > limit && (
        <Button label="Show 20 more actions" onPress={() => setLimit(limit + 20)} />
      )}
      {!actions.length && (
        <Empty title={counts.companies ? 'No tasks in this view' : 'Add a company to start'}>
          {counts.companies
            ? 'Choose another filter to review or reopen a task.'
            : 'Company-specific review steps will appear after you add companies.'}
        </Empty>
      )}
      {!counts.companies && (
        <Button label="Add companies" variant="primary" onPress={() => router.push('/setup')} />
      )}
    </View>
  );
}
