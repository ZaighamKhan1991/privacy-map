import type { Signal } from '../../lib/import/models';

// Append-only A–E review ledger. Synthetic subjects; labels may be explained, never silently deleted.
export const regression: { id: string; subject: string; expected: Signal; reason: string }[] = [
  {
    id: 'A01',
    subject: 'Your order confirmation for our free catalog',
    expected: 'BULK',
    reason: 'Non-commercial invitation is not an order event.',
  },
  {
    id: 'A02',
    subject: 'Order confirmation for reading this',
    expected: 'BULK',
    reason: 'Unclosed remainder.',
  },
  {
    id: 'A03',
    subject: 'Your invoice for the beta program',
    expected: 'BULK',
    reason: 'Unclosed remainder.',
  },
  {
    id: 'A04',
    subject: 'Your receipt for joining our discussion',
    expected: 'BULK',
    reason: 'Unclosed remainder.',
  },
  {
    id: 'A05',
    subject: 'Order confirmation: you are on the waitlist',
    expected: 'BULK',
    reason: 'Colon apposition is not an identifier.',
  },
  {
    id: 'A06',
    subject: 'Your package is on its way to a better future',
    expected: 'BULK',
    reason: 'Unclosed remainder.',
  },
  {
    id: 'B01',
    subject: 'Order confirmation; unsubscribe',
    expected: 'BULK',
    reason: 'Global list-mail marker wins.',
  },
  {
    id: 'B02',
    subject: 'Your order shipped — manage your email preferences',
    expected: 'BULK',
    reason: 'Global list-mail marker wins.',
  },
  {
    id: 'B03',
    subject: 'Receipt for order FN105 | newsletter and offers',
    expected: 'BULK',
    reason: 'Deliberate relabel from TRANSACTION, authorized by this brief.',
  },
  {
    id: 'C01',
    subject: 'Rethinking your delivery',
    expected: 'BULK',
    reason: 'Buried stem is not an event.',
  },
  { id: 'C02', subject: 'Your delivery', expected: 'BULK', reason: 'Bare stem is not an event.' },
  {
    id: 'D01',
    subject: 'How to reset your password in 3 steps',
    expected: 'BULK',
    reason: 'Tutorial is not a recovery message.',
  },
  {
    id: 'D02',
    subject: 'Opinion: Your invoice is ready',
    expected: 'BULK',
    reason: 'Editorial prefix is not a brand.',
  },
  {
    id: 'D03',
    subject: 'This week: your order has shipped',
    expected: 'BULK',
    reason: 'Editorial prefix is not a brand.',
  },
  {
    id: 'E01',
    subject: 'We’ve shipped your order',
    expected: 'SHIPPING',
    reason: 'Curly apostrophe and explicit sender event.',
  },
  {
    id: 'E02',
    subject: 'Here is your receipt',
    expected: 'TRANSACTION',
    reason: 'T9 preserves this common event shape.',
  },
  {
    id: 'E03',
    subject: 'Delivery confirmation - Northwind Coffee',
    expected: 'SHIPPING',
    reason: 'Capitalized brand sibling.',
  },
  {
    id: 'E04',
    subject: 'Your refund has been issued',
    expected: 'TRANSACTION',
    reason: 'Explicit completed payment event.',
  },
  {
    id: 'E05',
    subject: 'Your verification code is 729104',
    expected: 'ACCOUNT_RECOVERY',
    reason: 'Explicit verification identifier.',
  },
];
