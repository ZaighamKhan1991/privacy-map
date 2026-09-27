import { View } from 'react-native';
import { useWorkspace } from '../lib/workspace-context';
import { Body, colors } from './ui';
export default function StorageNotice() {
  const { storageError } = useWorkspace();
  return (
    <View
      aria-live="assertive"
      aria-atomic
      role={storageError ? 'alert' : undefined}
      style={
        storageError
          ? { backgroundColor: colors.amberBg, borderRadius: 12, padding: 16 }
          : undefined
      }
    >
      {storageError ? <Body>{storageError}</Body> : null}
    </View>
  );
}
