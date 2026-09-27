import { expect, it, vi } from 'vitest';
import { checkMailFile } from '../lib/import/file';
import { parseMbox } from '../lib/import/mbox';

const mailbox = (envelope: string) =>
  `${envelope}\nFrom: sender@cloudacorn.test\nSubject: Your receipt #FN123\n\nSynthetic body\n`;
it.each([
  ['Inbox', 'From - Mon Sep 08 12:00:00 2025'],
  ['mbox', 'From sender@cloudacorn.test Tue Sep  8 12:00:00 2026'],
])('accepts the bounded content of an extensionless %s file', async (name, envelope) => {
  const file = new File([mailbox(envelope)], name);
  const slice = vi.spyOn(file, 'slice');
  await checkMailFile(file, new AbortController().signal);
  expect(slice.mock.calls).toEqual([
    [0, 4],
    [0, 8192],
  ]);
  const result = await parseMbox(file.stream(), { importedAt: '2026-09-20' });
  expect(result.candidates[0]).toMatchObject({ domain: 'cloudacorn.test', signal: 'TRANSACTION' });
});
it('rejects ZIP magic even with an mbox extension and rejects plain text and single eml', async () => {
  await expect(
    checkMailFile(
      new File([new Uint8Array([80, 75, 3, 4, 0])], 'trick.mbox'),
      new AbortController().signal,
    ),
  ).rejects.toThrow('ZIP archives');
  for (const name of ['notes.txt', 'Inbox', 'message.eml', 'Inbox.msf']) {
    await expect(
      checkMailFile(
        new File(['From: sender@cloudacorn.test\nSubject: Your receipt\n\nText'], name),
        new AbortController().signal,
      ),
    ).rejects.toThrow('single MBOX mail file');
  }
});
it('leaves final validation to the parser for an mbox suffix and honours cancellation during sniffing', async () => {
  const file = new File(['not mail'], 'empty.mbox');
  await expect(checkMailFile(file, new AbortController().signal)).resolves.toBeUndefined();
  await expect(parseMbox(file.stream(), { importedAt: '2026-09-20' })).rejects.toThrow(
    'No supported MBOX',
  );
  const controller = new AbortController();
  vi.spyOn(file, 'slice').mockImplementation(() => {
    controller.abort();
    return new Blob(['xxxx']);
  });
  await expect(checkMailFile(file, controller.signal)).rejects.toThrow();
});
