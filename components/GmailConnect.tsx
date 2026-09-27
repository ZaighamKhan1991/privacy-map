import { Body } from './ui';
import { ImportResult } from '../lib/import/models';
export type GmailConnectProps = {
  onResult: (result: ImportResult) => void;
  onBusy: (busy: boolean) => void;
  onForget: () => void;
  rememberImports: boolean;
  onAccessChange?: (connected: boolean) => void;
};
export default function GmailConnect(_: GmailConnectProps) {
  return (
    <Body>
      Direct Gmail reading is available in the web app. Native Gmail access is not connected.
    </Body>
  );
}
