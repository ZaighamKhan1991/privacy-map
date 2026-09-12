import {
  Company,
  Dataset,
  Evidence,
  PolicyFact,
  PrivacyAction,
  validateDataset,
} from '../domain/models';

const reviewedAt = '2026-09-07'; // Manual source review, never the app's launch date.
const companies: Company[] = [
  {
    id: 'gmail',
    name: 'Gmail',
    parent: 'Google',
    category: 'Email',
    domain: 'gmail.com',
    isDemo: false,
  },
  {
    id: 'outlook',
    name: 'Outlook',
    parent: 'Microsoft',
    category: 'Email',
    domain: 'outlook.com',
    isDemo: false,
  },
  {
    id: 'proton',
    name: 'Proton Mail',
    parent: 'Proton',
    category: 'Email',
    domain: 'proton.me',
    isDemo: false,
  },
  {
    id: 'yahoo',
    name: 'Yahoo Mail',
    parent: 'Yahoo',
    category: 'Email',
    domain: 'mail.yahoo.com',
    isDemo: false,
  },
  {
    id: 'icloud',
    name: 'iCloud Mail',
    parent: 'Apple',
    category: 'Email',
    domain: 'icloud.com',
    isDemo: false,
  },
  {
    id: 'amazon',
    name: 'Amazon',
    parent: 'Amazon',
    category: 'Shopping',
    domain: 'amazon.com',
    isDemo: false,
  },
  {
    id: 'linkedin',
    name: 'LinkedIn',
    parent: 'Microsoft',
    category: 'Social',
    domain: 'linkedin.com',
    isDemo: false,
  },
  {
    id: 'uber',
    name: 'Uber',
    parent: 'Uber',
    category: 'Travel',
    domain: 'uber.com',
    isDemo: false,
  },
  {
    id: 'spotify',
    name: 'Spotify',
    parent: 'Spotify',
    category: 'Entertainment',
    domain: 'spotify.com',
    isDemo: false,
  },
  {
    id: 'airbnb',
    name: 'Airbnb',
    parent: 'Airbnb',
    category: 'Travel',
    domain: 'airbnb.com',
    isDemo: false,
  },
  {
    id: 'netflix',
    name: 'Netflix',
    parent: 'Netflix',
    category: 'Entertainment',
    domain: 'netflix.com',
    isDemo: false,
  },
  {
    id: 'instagram',
    name: 'Instagram',
    parent: 'Meta',
    category: 'Social',
    domain: 'instagram.com',
    isDemo: false,
  },
];
const evidence: Evidence[] = [];
const facts: PolicyFact[] = [];
const actions: PrivacyAction[] = [];
function fact(
  companyId: string,
  key: string,
  question: string,
  value: PolicyFact['value'],
  dataCategory: string,
  explanation: string,
  excerpt: string,
  url: string,
  sourceTitle: string,
  region: string,
  conditions: string | null,
  recipientCategory: PolicyFact['recipientCategory'] = null,
) {
  const id = `${companyId}-${key}`;
  evidence.push({
    id,
    claim: explanation,
    sourceKind: 'OFFICIAL_POLICY',
    scope: 'GENERAL_POLICY',
    sourceTitle,
    url,
    excerpt,
    reviewedAt,
    retrievedAt: reviewedAt,
    publishedAt: null,
    product: companies.find((c) => c.id === companyId)!.name,
    region,
    conditions,
    confidence: value === 'Conditional' ? 'CONDITIONAL' : 'DIRECT',
    rationale:
      'Direct statement in the official source. Authenticity does not establish personal applicability.',
    limitations:
      'This is a general published statement, not an inspection of your account, settings, or data. Policies and controls may change.',
    isDemo: false,
  });
  facts.push({
    id,
    companyId,
    question,
    value,
    dataCategory,
    explanation,
    evidenceId: id,
    recipientCategory,
  });
}
fact(
  'gmail',
  'content-ads',
  'Gmail content used for personalized ads?',
  'No',
  'Message content',
  'Google says it does not personalize ads using content from Gmail, Drive, or Photos. This does not rule out other processing or advertising based on other activity.',
  'We don’t show you personalized ads based on your content from Drive, Gmail, or Photos.',
  'https://policies.google.com/privacy?hl=en-US',
  'Google Privacy Policy — personalized services',
  'Google consumer services; English / US page',
  'Gmail content specifically; organizational accounts may have separate terms.',
);
fact(
  'gmail',
  'sale',
  'Personal information sold?',
  'No',
  'Personal information',
  'Google states that it does not sell personal information. This is not a claim that no information is ever disclosed.',
  'Google does not sell your personal information.',
  'https://policies.google.com/privacy?hl=en-US',
  'Google Privacy Policy — U.S. state disclosures',
  'U.S. state privacy disclosures; Google services',
  'Read the separate sharing disclosures for consent, service providers, and legal requests.',
);
fact(
  'proton',
  'metadata',
  'Email metadata accessible to the provider?',
  'Yes',
  'Email metadata',
  'Proton Mail says it can access sender and recipient addresses and other delivery metadata because of SMTP limitations.',
  '[…] we have access to the following email metadata: sender and recipient email addresses, […]',
  'https://proton.me/mail/privacy-policy',
  'Proton Mail — Privacy policy',
  'Proton Mail service; product-specific policy',
  'The policy attributes this access to SMTP limitations. The excerpt omits the rest of the metadata list. Metadata is distinct from encrypted message content.',
);
fact(
  'proton',
  'advertising',
  'User data used for advertising?',
  'No',
  'User data',
  'Proton Mail states that user data is not used for advertising purposes.',
  'User data is never used for advertising purposes.',
  'https://proton.me/mail/privacy-policy',
  'Proton Mail — Privacy policy',
  'Proton Mail service; product-specific policy',
  null,
);
fact(
  'spotify',
  'public-playlists',
  'Public playlists visible to other users?',
  'Yes',
  'Public profile and playlists',
  'Spotify explains that public playlists can be published to a profile, where other users can see them. This does not establish that any of your playlists are public.',
  'If a playlist is published to your profile and you make it private, it will no longer show up for other users.',
  'https://support.spotify.com/us/article/playlist-privacy-and-access/',
  'Spotify Support — Playlist privacy and access',
  'Spotify consumer service; U.S. support page',
  'Applies to public playlists published to a profile, not all playlists. Visibility and profile-publication settings matter.',
);
fact(
  'spotify',
  'advertising',
  'Data disclosed to advertising partners?',
  'Conditional',
  'User and usage data',
  'Spotify describes disclosure of user and usage data to advertising partners for relevant ads and measurement, with an exclusion for users under 18.',
  'So Spotify and our advertising partners can deliver more relevant advertising to you on the Spotify Service and online, and help measure the effectiveness of ads.',
  'https://www.spotify.com/us/legal/privacy-policy/',
  'Spotify Privacy Policy — advertising partners',
  'Spotify consumer service; U.S. policy',
  'The same disclosure row excludes users under 18. Age, available settings, and applicable law affect the practice. No named recipient or personal transfer is established.',
  'Advertising partners',
);

const controls = [
  {
    companyId: 'gmail',
    title: 'Review Google privacy controls',
    url: 'https://myaccount.google.com/data-and-privacy',
    sourceUrl: 'https://myaccount.google.com/intro/data-and-privacy',
    sourceTitle: 'Google Account — Data & privacy signed-out landing page',
    excerpt:
      'To choose what data is used to make Google services more useful to you, sign in to your Google Account',
    description:
      'Review activity and data controls in your Google Account. This may require signing in to Google in a separate tab.',
  },
  {
    companyId: 'proton',
    title: 'Review email tracker protection',
    url: 'https://proton.me/support/email-tracker-protection',
    sourceUrl: 'https://proton.me/support/email-tracker-protection',
    sourceTitle: 'Proton — Enhanced email tracker protection',
    excerpt: 'Tracking protection is enabled by default.',
    description:
      'Read Proton’s instructions for checking email tracking protection on each device. Privacy Map does not know your current setting.',
  },
  {
    companyId: 'spotify',
    title: 'Review tailored advertising settings',
    url: 'https://www.spotify.com/account/privacy/',
    sourceUrl: 'https://www.spotify.com/us/legal/privacy-policy/',
    sourceTitle: 'Spotify Privacy Policy — tailored advertising controls',
    excerpt: 'You can control tailored advertising through the ‘Tailored Ads’ setting.',
    description:
      'Open the privacy settings linked by Spotify’s policy to review tailored ads. Spotify may require sign-in and localize the page.',
  },
];
for (const control of controls) {
  const id = `${control.companyId}-controls`;
  const evidenceId = id;
  if (control.excerpt)
    evidence.push({
      id,
      claim: control.description,
      sourceKind: 'OFFICIAL_POLICY',
      scope: 'GENERAL_POLICY',
      sourceTitle: control.sourceTitle,
      url: control.sourceUrl,
      excerpt: control.excerpt,
      reviewedAt,
      retrievedAt: reviewedAt,
      publishedAt: null,
      product: companies.find((c) => c.id === control.companyId)!.name,
      region: 'Consumer service; settings may vary by device and region',
      conditions: 'External account settings may require sign-in.',
      confidence: 'CONDITIONAL',
      rationale: 'Official help page describes the control; account state was not inspected.',
      limitations: 'Opening instructions does not change settings or verify completion.',
      isDemo: false,
    });
  actions.push({
    id,
    companyId: control.companyId,
    title: control.title,
    description: control.description,
    instructions: [
      'Read the official instructions or settings in the separate tab.',
      'Choose the settings that fit your needs in that service.',
      'Return here and mark this step done only if you want to record your own progress.',
    ],
    url: control.url,
    evidenceId,
    isDemo: false,
  });
}
for (const company of companies.filter((c) => !facts.some((f) => f.companyId === c.id))) {
  const id = `${company.id}-unreviewed`;
  evidence.push({
    id,
    claim: 'Policy information not yet reviewed.',
    sourceKind: 'UNREVIEWED',
    scope: 'GENERAL_POLICY',
    sourceTitle: 'No reviewed source in this version',
    url: null,
    excerpt: null,
    retrievedAt: null,
    reviewedAt: null,
    publishedAt: null,
    product: company.name,
    region: 'Unknown',
    conditions: null,
    confidence: 'UNASSESSED',
    rationale: 'No policy source was reviewed for this entry.',
    limitations: 'Unknown does not mean the practice is absent.',
    isDemo: false,
  });
  facts.push({
    id,
    companyId: company.id,
    question: 'Data categories and privacy practices',
    value: 'Unknown',
    dataCategory: 'Not reviewed',
    explanation:
      'Policy information not yet reviewed. No conclusions about this service or your data are available here.',
    evidenceId: id,
    recipientCategory: null,
  });
  actions.push({
    id: `${company.id}-review`,
    companyId: company.id,
    title: `Review ${company.name} privacy controls`,
    description:
      'Use the service you already use to find its privacy settings. We have not reviewed an external control link for this catalog entry.',
    instructions: [
      `Open ${company.name} yourself using your usual app or saved bookmark.`,
      'Look for account, privacy, visibility, or advertising settings. Read the explanation before changing a setting.',
      'Use this task to record your own review. No settings are checked by Privacy Map.',
    ],
    url: null,
    evidenceId: id,
    isDemo: false,
  });
}
export const catalog: Dataset = validateDataset(
  {
    companies,
    evidence,
    facts,
    actions,
    findings: [],
    assessments: ['AI', 'BROKER', 'BREACH'].map((kind) => ({
      id: `personal-${kind}`,
      kind: kind as 'AI' | 'BROKER' | 'BREACH',
      category: kind,
      system: 'Unavailable provider',
      outcome: 'NOT_RUN',
      checkedAt: null,
      explanation:
        'Personal exposure scanning has not run. A separate local breach-list comparison can describe company history only.',
      evidenceId: null,
      isDemo: false,
    })),
  },
  'personal',
);
