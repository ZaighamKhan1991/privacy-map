import type { Signal } from '../../lib/import/models';

// Independently authored synthetic subjects. Frozen before classifier evaluation.
export const heldout: { id: string; subject: string; expected: Signal }[] = [
  {
    id: 'recovery-01',
    subject: 'Your Bramblepath password has been reset',
    expected: 'ACCOUNT_RECOVERY',
  },
  {
    id: 'recovery-02',
    subject: 'Verify your email address for Wrenbasket',
    expected: 'ACCOUNT_RECOVERY',
  },
  {
    id: 'recovery-03',
    subject: 'Use 483921 to reset your Juniper Quill password',
    expected: 'ACCOUNT_RECOVERY',
  },
  {
    id: 'recovery-04',
    subject: 'Confirm this email to finish verifying your Tallow Grove account',
    expected: 'ACCOUNT_RECOVERY',
  },
  {
    id: 'recovery-05',
    subject: 'A password reset was requested for your Copper Finch account',
    expected: 'ACCOUNT_RECOVERY',
  },
  {
    id: 'recovery-06',
    subject: 'Your Moss Harbor email verification link',
    expected: 'ACCOUNT_RECOVERY',
  },
  {
    id: 'recovery-07',
    subject: 'Here is the link you requested to reset your Fernfolio password',
    expected: 'ACCOUNT_RECOVERY',
  },
  {
    id: 'recovery-08',
    subject: 'Lark Assembly: please verify that this is your email',
    expected: 'ACCOUNT_RECOVERY',
  },
  {
    id: 'recovery-09',
    subject: 'Reset your password for Pebble Lantern',
    expected: 'ACCOUNT_RECOVERY',
  },
  {
    id: 'recovery-10',
    subject: 'Verification code 760114 for your Willow Atlas account',
    expected: 'ACCOUNT_RECOVERY',
  },
  {
    id: 'recovery-11',
    subject: 'Finish verifying your email at Clover Circuit',
    expected: 'ACCOUNT_RECOVERY',
  },
  {
    id: 'recovery-12',
    subject: 'Your password reset link expires in 20 minutes - Dapple Desk',
    expected: 'ACCOUNT_RECOVERY',
  },
  {
    id: 'policy-01',
    subject: 'We have updated the Bramblepath privacy policy',
    expected: 'POLICY_NOTICE',
  },
  {
    id: 'policy-02',
    subject: 'Changes to the Wrenbasket Terms of Service take effect October 12',
    expected: 'POLICY_NOTICE',
  },
  {
    id: 'policy-03',
    subject: 'Juniper Quill: an update to our privacy notice',
    expected: 'POLICY_NOTICE',
  },
  {
    id: 'policy-04',
    subject: 'Our revised terms apply to your Tallow Grove account next month',
    expected: 'POLICY_NOTICE',
  },
  {
    id: 'policy-05',
    subject: 'Copper Finch is changing its data retention policy',
    expected: 'POLICY_NOTICE',
  },
  {
    id: 'policy-06',
    subject: 'Notice of changes to the Moss Harbor user agreement',
    expected: 'POLICY_NOTICE',
  },
  {
    id: 'policy-07',
    subject: 'Please review the updated Fernfolio privacy statement',
    expected: 'POLICY_NOTICE',
  },
  {
    id: 'policy-08',
    subject: 'Lark Assembly terms and privacy policy have changed',
    expected: 'POLICY_NOTICE',
  },
  {
    id: 'policy-09',
    subject: 'We are updating how Pebble Lantern describes its use of cookies',
    expected: 'POLICY_NOTICE',
  },
  {
    id: 'policy-10',
    subject: 'Willow Atlas: revised service terms effective November 1',
    expected: 'POLICY_NOTICE',
  },
  {
    id: 'signup-01',
    subject: 'Welcome to Bramblepath, your account is ready',
    expected: 'SIGNUP',
  },
  {
    id: 'signup-02',
    subject: 'Thanks for signing up for Wrenbasket',
    expected: 'SIGNUP',
  },
  {
    id: 'signup-03',
    subject: 'You are all set to get started with Juniper Quill',
    expected: 'SIGNUP',
  },
  {
    id: 'signup-04',
    subject: 'Welcome aboard Tallow Grove',
    expected: 'SIGNUP',
  },
  {
    id: 'signup-05',
    subject: 'Your new Copper Finch account has been created',
    expected: 'SIGNUP',
  },
  {
    id: 'signup-06',
    subject: 'Welcome to Moss Harbor! Here is how to get started',
    expected: 'SIGNUP',
  },
  {
    id: 'signup-07',
    subject: 'Fernfolio registration received - one more step to finish',
    expected: 'SIGNUP',
  },
  {
    id: 'signup-08',
    subject: 'Thanks for joining Lark Assembly',
    expected: 'SIGNUP',
  },
  {
    id: 'signup-09',
    subject: 'Pebble Lantern: complete the signup you started',
    expected: 'SIGNUP',
  },
  {
    id: 'signup-10',
    subject: 'Welcome, new Willow Atlas member',
    expected: 'SIGNUP',
  },
  {
    id: 'transaction-01',
    subject: 'Your Bramblepath receipt for $18.40',
    expected: 'TRANSACTION',
  },
  {
    id: 'transaction-02',
    subject: 'Wrenbasket order WB-73061 has been confirmed',
    expected: 'TRANSACTION',
  },
  {
    id: 'transaction-03',
    subject: 'Invoice JQ-8042 for your Juniper Quill subscription',
    expected: 'TRANSACTION',
  },
  {
    id: 'transaction-04',
    subject: 'Thank you for your purchase - Tallow Grove order TG-5509',
    expected: 'TRANSACTION',
  },
  {
    id: 'transaction-05',
    subject: 'Copper Finch: receipt for your payment on September 16',
    expected: 'TRANSACTION',
  },
  {
    id: 'transaction-06',
    subject: 'We received your order MH-2185 at Moss Harbor',
    expected: 'TRANSACTION',
  },
  {
    id: 'transaction-07',
    subject: 'Your monthly Fernfolio invoice is ready',
    expected: 'TRANSACTION',
  },
  {
    id: 'transaction-08',
    subject: 'Payment received: Lark Assembly receipt LA-91807',
    expected: 'TRANSACTION',
  },
  {
    id: 'transaction-09',
    subject: "Here is your receipt for yesterday's Pebble Lantern purchase",
    expected: 'TRANSACTION',
  },
  {
    id: 'transaction-10',
    subject: 'Willow Atlas order confirmation WA-64280',
    expected: 'TRANSACTION',
  },
  {
    id: 'transaction-11',
    subject: 'Clover Circuit invoice CC-11406 is attached',
    expected: 'TRANSACTION',
  },
  {
    id: 'transaction-12',
    subject: 'Dapple Desk: your digital download purchase is confirmed',
    expected: 'TRANSACTION',
  },
  {
    id: 'shipping-01',
    subject: 'Your Bramblepath order BP-1938 has shipped',
    expected: 'SHIPPING',
  },
  {
    id: 'shipping-02',
    subject: 'Wrenbasket package WB-2704 was delivered today',
    expected: 'SHIPPING',
  },
  {
    id: 'shipping-03',
    subject: 'Your Juniper Quill parcel is out for delivery',
    expected: 'SHIPPING',
  },
  {
    id: 'shipping-04',
    subject: 'Tallow Grove shipment TG-6651 will arrive on Friday',
    expected: 'SHIPPING',
  },
  {
    id: 'shipping-05',
    subject: 'We could not deliver your Copper Finch parcel this morning',
    expected: 'SHIPPING',
  },
  {
    id: 'shipping-06',
    subject: 'Moss Harbor: your package has left our warehouse',
    expected: 'SHIPPING',
  },
  {
    id: 'shipping-07',
    subject: 'Delivery rescheduled for your Fernfolio order FF-8721',
    expected: 'SHIPPING',
  },
  {
    id: 'shipping-08',
    subject: 'Your Lark Assembly shipment is delayed in transit',
    expected: 'SHIPPING',
  },
  {
    id: 'shipping-09',
    subject: 'Pebble Lantern parcel PL-7311 is on its way to you',
    expected: 'SHIPPING',
  },
  {
    id: 'shipping-10',
    subject: 'Your Willow Atlas order was handed to the courier',
    expected: 'SHIPPING',
  },
  {
    id: 'shipping-11',
    subject: 'Clover Circuit: delivery completed for package CC-9507',
    expected: 'SHIPPING',
  },
  {
    id: 'shipping-12',
    subject: 'Tracking is available for your Dapple Desk shipment DD-4512',
    expected: 'SHIPPING',
  },
  {
    id: 'bulk-01',
    subject: '',
    expected: 'BULK',
  },
  {
    id: 'bulk-02',
    subject: 'A little something from Bramblepath',
    expected: 'BULK',
  },
  {
    id: 'bulk-03',
    subject: 'Welcome spring with Wrenbasket',
    expected: 'BULK',
  },
  {
    id: 'bulk-04',
    subject: 'Sign up for Juniper Quill today and save 15%',
    expected: 'BULK',
  },
  {
    id: 'bulk-05',
    subject: 'Free shipping all weekend at Tallow Grove',
    expected: 'BULK',
  },
  {
    id: 'bulk-06',
    subject: 'Your next favorite is on its way: meet the Copper Finch autumn collection',
    expected: 'BULK',
  },
  {
    id: 'bulk-07',
    subject: 'Moss Harbor guide: how to reset a forgotten password',
    expected: 'BULK',
  },
  {
    id: 'bulk-08',
    subject: 'Still deciding? Your Fernfolio basket is waiting',
    expected: 'BULK',
  },
  {
    id: 'bulk-09',
    subject: 'Lark Assembly newsletter - September edition',
    expected: 'BULK',
  },
  {
    id: 'bulk-10',
    subject: 'Need an invoice template? Try Pebble Lantern',
    expected: 'BULK',
  },
  {
    id: 'bulk-11',
    subject: 'Willow Atlas explains why receipts matter',
    expected: 'BULK',
  },
  {
    id: 'bulk-12',
    subject: 'Clover Circuit: tell us what you think',
    expected: 'BULK',
  },
  {
    id: 'bulk-13',
    subject: 'Dapple Desk invitation: join our design workshop',
    expected: 'BULK',
  },
  {
    id: 'bulk-14',
    subject: 'Bramblepath password reset scams: what to watch for',
    expected: 'BULK',
  },
  {
    id: 'bulk-15',
    subject: 'Meet our newest Wrenbasket members',
    expected: 'BULK',
  },
  {
    id: 'bulk-16',
    subject: 'Juniper Quill: order confirmation email design ideas',
    expected: 'BULK',
  },
  {
    id: 'bulk-17',
    subject: 'Shipping update',
    expected: 'BULK',
  },
  {
    id: 'bulk-18',
    subject: 'Tallow Grove privacy policy',
    expected: 'BULK',
  },
  {
    id: 'bulk-19',
    subject: 'Copper Finch verification tips for small teams',
    expected: 'BULK',
  },
  {
    id: 'bulk-20',
    subject: 'Moss Harbor: our delivery promise',
    expected: 'BULK',
  },
  {
    id: 'bulk-21',
    subject: 'Re: Fernfolio',
    expected: 'BULK',
  },
  {
    id: 'bulk-22',
    subject: 'Lark Assembly has a question for you',
    expected: 'BULK',
  },
  {
    id: 'bulk-23',
    subject: 'Pebble Lantern sale ends tonight - order now',
    expected: 'BULK',
  },
  {
    id: 'bulk-24',
    subject: 'Willow Atlas welcomes a new chief designer',
    expected: 'BULK',
  },
  {
    id: 'bulk-25',
    subject: 'A fresh start for your inbox with Clover Circuit',
    expected: 'BULK',
  },
  {
    id: 'bulk-26',
    subject: 'Dapple Desk: save on your first subscription',
    expected: 'BULK',
  },
];
