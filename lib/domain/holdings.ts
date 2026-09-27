import { z } from 'zod';
import { Signal, SignalSchema, canonicalSignals } from '../import/models';

export const HoldingSchema = z.enum(['EMAIL', 'ACCOUNT', 'BILLING', 'POSTAL_ADDRESS']);
export const HoldingConfidenceSchema = z.enum(['LIKELY', 'POSSIBLE']);
export const HoldingInferenceSchema = z
  .object({
    holding: HoldingSchema,
    confidence: HoldingConfidenceSchema,
    basis: z.string().min(1),
  })
  .strict();
export type HoldingInference = z.infer<typeof HoldingInferenceSchema>;
export type Holding = z.infer<typeof HoldingSchema>;
export const holdingLabels: Record<Holding, string> = {
  EMAIL: 'your email address',
  ACCOUNT: 'account details',
  BILLING: 'billing details',
  POSTAL_ADDRESS: 'your postal address',
};
export const HOLDING_DISCLAIMER =
  'This is an inference from your mail; it is not a company-published statement and is not verified.';
const rules: Partial<Record<Signal, HoldingInference>> = {
  CREDENTIAL_SAVED: {
    holding: 'ACCOUNT',
    confidence: 'LIKELY',
    basis: 'A saved login for this site exists in the file you provided.',
  },
  ACCOUNT_RECOVERY: {
    holding: 'ACCOUNT',
    confidence: 'LIKELY',
    basis: 'A password-reset or verification message was sent to you.',
  },
  POLICY_NOTICE: {
    holding: 'ACCOUNT',
    confidence: 'POSSIBLE',
    basis: 'Companies usually email policy changes to registered users.',
  },
  SIGNUP: {
    holding: 'ACCOUNT',
    confidence: 'POSSIBLE',
    basis: 'A welcome or signup message was sent; signup may not have completed.',
  },
  TRANSACTION: {
    holding: 'BILLING',
    confidence: 'LIKELY',
    basis: 'A receipt, invoice or order confirmation was sent to you.',
  },
  SHIPPING: {
    holding: 'POSTAL_ADDRESS',
    confidence: 'LIKELY',
    basis: 'A shipping or delivery message was sent to you.',
  },
};
export function inferHoldings(signals: Signal[]): HoldingInference[] {
  const parsed = z.array(SignalSchema).parse(signals);
  if (!parsed.length) return [];
  const holdings = new Map<Holding, HoldingInference>(
    parsed.some((s) => s !== 'CREDENTIAL_SAVED')
      ? [
          [
            'EMAIL',
            { holding: 'EMAIL', confidence: 'LIKELY', basis: 'They sent mail to your address.' },
          ],
        ]
      : [],
  );
  for (const signal of canonicalSignals(parsed)) {
    const rule = rules[signal];
    if (
      rule &&
      (!holdings.has(rule.holding) ||
        (rule.confidence === 'LIKELY' && holdings.get(rule.holding)?.confidence === 'POSSIBLE'))
    )
      holdings.set(rule.holding, { ...rule });
  }
  return z
    .array(HoldingInferenceSchema)
    .parse(
      HoldingSchema.options.flatMap((holding) =>
        holdings.has(holding) ? [holdings.get(holding)!] : [],
      ),
    );
}
export function holdingGroup(signals?: Signal[]): Holding | 'UNKNOWN' {
  const inferred = signals ? inferHoldings(signals) : [];
  return (
    (['POSTAL_ADDRESS', 'BILLING', 'ACCOUNT', 'EMAIL'] as const).find((h) =>
      inferred.some((i) => i.holding === h),
    ) ?? 'UNKNOWN'
  );
}
export const holdingGroupLabels = {
  POSTAL_ADDRESS: 'Likely postal address',
  BILLING: 'Likely billing details',
  ACCOUNT: 'Possible or likely account',
  EMAIL: 'Email clue only',
  UNKNOWN: 'No import evidence',
};
