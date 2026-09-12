import { Body } from './ui';
import { ImportResult } from '../lib/import/models';
export type MailImportProps = {
  onResult: (result: ImportResult) => void;
  onForget: () => void;
  onBusy: (busy: boolean) => void;
};
export default function MailImport(_: MailImportProps) {
  return (
    <Body>Mail-file import is available in the web app. Native file import is not available.</Body>
  );
}
