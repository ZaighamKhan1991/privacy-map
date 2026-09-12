import StorageNotice from './StorageNotice';
import React from 'react';
import { Modal, ScrollView, View } from 'react-native';
import { Button, Heading, styles, colors } from './ui';
export type PanelProps = { title: string; onClose: () => void; children: React.ReactNode };
export default function Panel({ title, onClose, children }: PanelProps) {
  return (
    <Modal transparent animationType="none" onRequestClose={onClose}>
      <View
        style={{ flex: 1, backgroundColor: '#233C3655', justifyContent: 'center', padding: 16 }}
      >
        <View
          accessibilityViewIsModal
          style={{ backgroundColor: colors.bg, borderRadius: 20, padding: 24, maxHeight: '90%' }}
        >
          <ScrollView>
            <View style={styles.stack}>
              <Heading>{title}</Heading>
              <Button label="Close panel" icon="close" onPress={onClose} />
              <StorageNotice />
              {children}
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
