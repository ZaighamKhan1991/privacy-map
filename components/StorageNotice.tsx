import { View } from 'react-native';
import { useWorkspace } from '../lib/workspace-context';
import { Body, colors } from './ui';
export default function StorageNotice() {
  const { storageError } = useWorkspace();
  return storageError ? (
    <View role="alert" style={{ backgroundColor: colors.amberBg, borderRadius: 12, padding: 16 }}>
      <Body>{storageError}</Body>
    </View>
  ) : null;
}
