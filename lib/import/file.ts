import { ENVELOPE } from './mbox';

// Only bounded slices are inspected; names and decoded bytes never enter app state.
export async function checkMailFile(file: Blob & { name: string }, signal: AbortSignal) {
  signal.throwIfAborted();
  const magic = new Uint8Array(await file.slice(0, 4).arrayBuffer());
  signal.throwIfAborted();
  if (magic[0] === 0x50 && magic[1] === 0x4b && magic[2] === 0x03 && magic[3] === 0x04)
    throw new Error(
      'Choose an extracted .mbox file. ZIP archives and other file types are not supported.',
    );
  const header = new TextDecoder('utf-8').decode(await file.slice(0, 8192).arrayBuffer());
  signal.throwIfAborted();
  if (
    !ENVELOPE.test(header.split(/\r?\n/, 1)[0] ?? '') &&
    !file.name.toLowerCase().endsWith('.mbox')
  )
    throw new Error(
      'Choose a single MBOX mail file, with or without a filename extension: a Thunderbird folder file or the mbox file inside an Apple Mail export. Plain text, .msf indexes, single .eml messages and folders are not supported.',
    );
}
