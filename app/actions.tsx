import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { useWorkspace } from '../lib/workspace-context';
import { workspaceCounts } from '../lib/domain/workspace';
import { Body, Button, Empty, Filters, Heading, Small, styles } from '../components/ui';
import ActionCard from '../components/ActionCard';

export default function Actions() {
  const { data, workspace } = useWorkspace();
  const [filter, setFilter] = useState('To do');
  const counts = workspaceCounts(workspace, data);
  const actions = data.actions.filter(
    (a) =>
      workspace.companyIds.includes(a.companyId) &&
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
        onChange={setFilter}
      />
      {actions.map((action) => (
        <ActionCard key={action.id} action={action} />
      ))}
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
