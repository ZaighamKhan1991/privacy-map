import type { WorkspaceAction } from '../lib/domain/requests';
import ActionCard from './ActionCard';
import RequestActionCard from './RequestActionCard';
export default function TaskCard({ action }: { action: WorkspaceAction }) {
  return 'requestKind' in action ? (
    <RequestActionCard action={action} />
  ) : (
    <ActionCard action={action} />
  );
}
