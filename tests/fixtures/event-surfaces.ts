// Authored rule coverage, deliberately separate from blind held-out evidence.
// Three surface variants per row. These are not a recall measurement.
export const eventSurfaces: Record<string, string[]> = {
  S1: [
    'Your parcel has arrived',
    'Shipment AB472 was dispatched',
    'Your item is arriving tomorrow',
  ],
  S2: ["We've shipped your order", 'We have sent your item', 'We dispatched your parcel'],
  S3: ['Tracking number: AX827', 'Your shipment details AX828', 'Shipment information is AX829'],
  S4: ['Delivery confirmation', 'Your dispatch confirmation', 'Shipping confirmation'],
  S5: ['Out for delivery today', 'Out for delivery tomorrow', 'Out for delivery on Monday'],
  T1: ['Your invoice is due', 'Receipt #AX921', 'Invoice for your CedarFable membership'],
  T2: [
    'Order confirmation #AX101',
    'Your order confirmation',
    'Order confirmation for your purchase',
  ],
  T3: [
    'Payment receipt: AX201',
    'Payment confirmation for your plan',
    'Payment receipt from CedarFable',
  ],
  T4: ['Order #AX301 confirmed', 'Your order is confirmed', 'Order has been confirmed'],
  T5: ['Thanks for your payment', 'Thank you for your purchase', 'Thanks for your order'],
  T6: ["We've received your payment", 'We have received your order', 'We received your payment'],
  T7: ['Your payment is complete', 'Your payment was received', 'Your payment has been successful'],
  T8: [
    'Your refund has been processed',
    'Your refund has been issued',
    'Your refund has been processed today',
  ],
  T9: ['Here is your receipt', "Here's your invoice", 'Here is your invoice for your membership'],
  T10: [
    'Your CedarFable renewal receipt',
    'Your concert ticket confirmation',
    'Your reservation confirmation',
  ],
  R1: ['Password reset requested', 'Your password reset email', 'Password reset instructions'],
  R2: ['Reset your password', 'Please reset your password', 'Reset your password for your account'],
  R3: ['Verify your email address', 'Please confirm your email', 'Confirm your email address'],
  R4: [
    "Here's your password reset link",
    'Here is your password reset link',
    'Here is your password reset link for your account',
  ],
  R5: ['Verification code: 278094', 'Your verification code is 278095', 'Verification code 278096'],
  P1: [
    "We've updated our privacy statement",
    'Update to the data policy',
    'Updates to our terms of use',
  ],
  P2: [
    'Our privacy notice update',
    'The terms of service has been updated',
    'Privacy policy has been updated',
  ],
  P3: ['Changes to our terms', 'Changes to our terms of use', 'Changes to our terms of service'],
  P4: [
    'Important changes to our privacy policy',
    'Important changes to our terms of use',
    'Important changes to our terms of service',
  ],
  G1: ['Welcome to CedarFable', 'Welcome to Orchard Vale', 'Welcome to LumenCraft'],
  G2: [
    'Thanks for signing up for CedarFable',
    'Thanks for signing up to Orchard Vale',
    'Thanks for signing up LumenCraft',
  ],
  G3: ['Your new account is ready', 'Your account is now active', 'Your account has been created'],
};
export const authoredEvents = Object.entries(eventSurfaces).flatMap(([row, surfaces]) =>
  surfaces.map((surface) => ({ row, subject: `CedarFable: ${surface}` })),
);
export const shapeInventory = {
  brandInsertion: ['Your CedarFable renewal receipt'],
  leadIn: ['Here is your receipt', "We've shipped your order"],
  reversedAgentVerb: ['We received your payment', 'Your payment was received'],
  identifierFree: ['Delivery confirmation', 'Your account is now active'],
  nounVariety: [
    'Your parcel has arrived',
    'Your item is arriving tomorrow',
    'Shipment AB472 was dispatched',
  ],
  multiWordBrand: ['Welcome to Orchard Vale', 'Thanks for signing up to Orchard Vale'],
  nonOrderBilling: [
    'Your refund has been issued',
    'Your payment is complete',
    'Your invoice is due',
  ],
};
