import type { HoldingInference } from '../domain/holdings';

export const INFERENCE_CAPTION =
  'Inference from your mail — not company statements, and not verified.';
export const RECORDS_INFERENCE_CAPTION =
  'Inference from your imported records — not company statements, and not verified.';
export const CREDENTIAL_INFERENCE_CAPTION =
  'Inference from your saved-login file — current ownership and company holdings are not verified.';

// Display abbreviations only; the inference rules and full evidence basis are unchanged.
export function shortHoldingBasis(item: HoldingInference): string {
  switch (item.holding) {
    case 'EMAIL':
      return 'Mail to your address';
    case 'BILLING':
      return 'Receipt or order confirmation';
    case 'POSTAL_ADDRESS':
      return 'Shipping or delivery mail';
    case 'ACCOUNT':
      if (item.basis === 'A saved login for this site exists in the file you provided.')
        return 'Saved login in your file';
      if (item.confidence === 'LIKELY') return 'Password-reset or verification mail';
      return item.basis.startsWith('Companies usually')
        ? 'Policy-change mail'
        : 'Welcome or signup mail';
  }
}
