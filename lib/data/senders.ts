// A deliberately small suffix list, not a complete Public Suffix List.
export const multiPartSuffixes = new Set([
  'co.uk',
  'org.uk',
  'ac.uk',
  'com.au',
  'co.jp',
  'co.nz',
  'co.in',
  'com.br',
]);
export const excludedSenders = [
  'sendgrid.net',
  'sendgrid.com',
  'mailgun.org',
  'mailgun.net',
  'amazonses.com',
  'mailchimp.com',
  'mcsv.net',
  'mcdlv.net',
  'sparkpostmail.com',
  'mandrillapp.com',
  'postmarkapp.com',
  'hubspot.com',
  'hubspotemail.net',
  'salesforce.com',
  'exacttarget.com',
  'intercom-mail.com',
  'customeriomail.com',
  'klaviyomail.com',
  'sendinblue.com',
  'brevo.com',
  'zendesk.com',
  'notifications.google.com',
  'bounces.google.com',
];
// These domains commonly identify an individual sender, not the company they represent.
export const personalMailDomains = [
  'gmail.com',
  'googlemail.com',
  'outlook.com',
  'hotmail.com',
  'live.com',
  'yahoo.com',
  'icloud.com',
  'me.com',
  'aol.com',
  'proton.me',
  'protonmail.com',
];
export function isExcludedSender(domain: string) {
  return [...excludedSenders, ...personalMailDomains].some(
    (excluded) => domain === excluded || domain.endsWith(`.${excluded}`),
  );
}
export function isDomain(domain: string) {
  return (
    domain.length <= 253 &&
    /^[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?$/.test(domain) &&
    domain.split('.').length >= 2 &&
    domain
      .split('.')
      .every(
        (part) =>
          part.length > 0 && part.length <= 63 && !part.startsWith('-') && !part.endsWith('-'),
      ) &&
    !/^\d+(?:\.\d+)+$/.test(domain) &&
    /[a-z]/.test(domain.split('.').at(-1)!)
  );
}
export function registrableDomain(domain: string): string | null {
  const normalized = domain.toLowerCase().replace(/\.$/, '');
  if (!isDomain(normalized)) return null;
  const parts = normalized.split('.');
  const suffix = parts.slice(-2).join('.');
  const generic = new Set(['co', 'com', 'net', 'org', 'ac', 'gov', 'edu', 'or', 'ne', 'go']);
  if (multiPartSuffixes.has(suffix) || (parts.length > 2 && generic.has(parts[parts.length - 2]!)))
    return parts.length > 2 ? parts.slice(-3).join('.') : null;
  return suffix;
}
export function discoveredId(domain: string) {
  // Deterministic, collision-free ASCII encoding; no dots that resemble asset extensions in URLs.
  return `discovered-${Array.from(domain, (character) => character.charCodeAt(0).toString(16).padStart(2, '0')).join('')}`;
}
