import { useEffect, useId, useRef, useState } from 'react';
import { View } from 'react-native';
import { Body, Button, Small, styles } from './ui';
import { parsePasswordCsv } from '../lib/import/passwords';
import type { MailImportProps } from './MailImport';

export default function PasswordImport({ onResult, onForget, onBusy }: MailImportProps) {
  const id = useId();
  const controller = useRef<AbortController | null>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  useEffect(() => () => controller.current?.abort(), []);
  async function read(file: File) {
    setError('');
    if (!file.name.toLowerCase().endsWith('.csv')) {
      setError(
        'Choose an explicitly exported password-manager .csv file. ZIP archives are not read here.',
      );
      return;
    }
    if (!file.size) {
      setError(
        'This file is empty. Choose a password export containing a header and saved-login rows.',
      );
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
      const result = await parsePasswordCsv(file.stream(), {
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
      <Body>
        This CSV contains readable passwords. Anyone with the file can read them. Choose it only for
        this local import and delete the exported CSV afterwards; keep your password manager itself.
      </Body>
      <Small>
        Only the URL/site column is selected. Usernames, passwords, and notes are skipped, never
        displayed or saved. No file is uploaded. Saved logins may be stale or belong to someone
        else.
      </Small>
      <label htmlFor={id} style={{ color: '#233C36', fontSize: 16, fontWeight: 600 }}>
        Choose password CSV
      </label>
      <input
        id={id}
        type="file"
        accept=".csv,text/csv"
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
              aria-label="Password CSV import progress"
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
        rejection decisions remain. Clear all app data in Settings removes those too; your original
        file is not changed.
      </Small>
    </View>
  );
}
