import { useEffect, useId, useRef, useState } from 'react';
import { View } from 'react-native';
import { Body, Button, Small, styles } from './ui';
import { checkMailFile } from '../lib/import/file';
import { parseMbox } from '../lib/import/mbox';
import type { MailImportProps } from './MailImport';

export default function MailImport({ onResult, onForget, onBusy }: MailImportProps) {
  const id = useId();
  const controller = useRef<AbortController | null>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  useEffect(() => () => controller.current?.abort(), []);
  async function read(file: File) {
    setError('');
    if (!file.size) {
      setError('This file is empty. Choose a mail export containing messages.');
      return;
    }
    if (typeof file.stream !== 'function') {
      setError(
        'This browser does not support streaming file import. Try the web app in a supported browser.',
      );
      return;
    }
    const abort = new AbortController();
    controller.current = abort;
    setBusy(true);
    onBusy(true);
    setProgress(0);
    try {
      await checkMailFile(file, abort.signal);
      const result = await parseMbox(file.stream(), {
        importedAt: new Date().toISOString().slice(0, 10),
        signal: abort.signal,
        onProgress: (bytes) => setProgress(Math.min(100, Math.floor((bytes / file.size) * 100))),
      });
      if (!abort.signal.aborted) onResult(result);
    } catch (cause) {
      if (!abort.signal.aborted)
        setError(
          cause instanceof Error
            ? cause.message
            : 'The file could not be read. No partial results were added.',
        );
    } finally {
      if (controller.current === abort) {
        controller.current = null;
        setBusy(false);
        onBusy(false);
      }
    }
  }
  return (
    <View style={{ gap: 12 }}>
      <label htmlFor={id} style={{ color: '#233C36', fontSize: 16, fontWeight: 600 }}>
        Choose your mail file (MBOX, with or without an extension)
      </label>
      <Small>Select one mail file, not a folder, .msf index or ZIP archive.</Small>
      <input
        id={id}
        type="file"
        disabled={busy}
        style={{
          maxWidth: '100%',
          width: '100%',
          minHeight: 48,
          padding: 10,
          border: '1px solid #7A8A80',
          borderRadius: 10,
        }}
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = '';
          if (file) void read(file);
        }}
      />
      <View aria-live="polite" aria-atomic role={busy ? 'status' : undefined} style={{ gap: 8 }}>
        {busy && (
          <>
            <Body>Reading on this device… {progress}%</Body>
            <progress
              aria-label="Mail import progress"
              max={100}
              value={progress}
              style={{ width: '100%' }}
            />
            <Small>You can cancel. Nothing joins your map until you confirm it.</Small>
          </>
        )}
      </View>
      <View aria-live="assertive" aria-atomic role={error ? 'alert' : undefined}>
        {error ? <Body>{error}</Body> : null}
      </View>
      <View style={styles.row}>
        {busy && (
          <Button
            label="Cancel reading"
            onPress={() => {
              controller.current?.abort();
              setError('Reading cancelled. No partial results were added.');
            }}
          />
        )}
        <Button
          label="Forget this import"
          onPress={() => {
            controller.current?.abort();
            setError('');
            setProgress(0);
            onForget();
          }}
        />
      </View>
      <Small>
        Forgetting clears the current suggestions and reading summary. Confirmed companies and your
        rejection decisions remain. Use Suggest again below to revisit one removed domain on your
        next import. Your original file is not changed.
      </Small>
    </View>
  );
}
