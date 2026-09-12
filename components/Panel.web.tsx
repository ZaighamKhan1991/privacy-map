import StorageNotice from './StorageNotice';
import React, { useEffect, useRef } from 'react';
import { View } from 'react-native';
import { Button, Heading, styles } from './ui';
import type { PanelProps } from './Panel';
export default function Panel({ title, onClose, children }: PanelProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const dialog = ref.current!;
    dialog.showModal();
    const cancel = (e: Event) => {
      e.preventDefault();
      closeRef.current();
    };
    const trapFocus = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') return;
      const elements = [
        ...dialog.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex="0"]',
        ),
      ].filter((el) => !el.hasAttribute('disabled') && el.getClientRects().length > 0);
      const first = elements[0];
      const last = elements[elements.length - 1];
      if (!first || !last) {
        event.preventDefault();
        dialog.focus();
        return;
      }
      if (
        event.shiftKey &&
        (document.activeElement === first || document.activeElement === dialog)
      ) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    dialog.addEventListener('cancel', cancel);
    dialog.addEventListener('keydown', trapFocus);
    return () => {
      dialog.removeEventListener('cancel', cancel);
      dialog.removeEventListener('keydown', trapFocus);
      dialog.close();
      previous?.focus();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      style={{
        border: '1px solid #DDE4DB',
        borderRadius: 20,
        padding: 0,
        width: 'min(580px, calc(100vw - 24px))',
        maxHeight: '90dvh',
        background: '#F7F8F3',
        color: '#233C36',
      }}
    >
      <div style={{ padding: 24, overflowWrap: 'anywhere' }}>
        <View style={styles.stack}>
          <View style={[styles.row, { justifyContent: 'space-between' }]}>
            <Heading>{title}</Heading>
            <Button label="Close panel" icon="close" onPress={onClose} />
          </View>
          <StorageNotice />
          {children}
        </View>
      </div>
    </dialog>
  );
}
