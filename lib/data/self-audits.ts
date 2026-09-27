import { z } from 'zod';
import { HttpsUrlSchema } from '../domain/models';
import { AuditKindSchema } from '../domain/self-audit';

export const auditSteps = z
  .array(
    z
      .object({
        kind: AuditKindSchema,
        title: z.string().min(1),
        description: z.string().min(1),
        question: z.string().min(1),
        instructions: z.string().min(1),
        url: HttpsUrlSchema.nullable(),
        sourceUrl: HttpsUrlSchema,
        reviewedAt: z.iso.date(),
        limitation: z.string().min(1),
      })
      .strict(),
  )
  .length(3)
  .parse([
    {
      kind: 'AD_PROFILE',
      title: 'Google advertising profile',
      description: 'Review whether Google uses personalization for the ads you see.',
      question: 'Does My Ad Center show personalized ads turned on?',
      instructions:
        'Open My Ad Center and inspect the Personalized ads setting. Report only yes or no; do not copy topics, interests, or personal details here.',
      url: 'https://myadcenter.google.com/',
      sourceUrl: 'https://support.google.com/My-Ad-Center-Help/answer/12155451?hl=en',
      reviewedAt: '2026-09-13',
      limitation:
        'Sign-in and enabled cookies may be needed. Privacy Map cannot inspect or verify your personal settings.',
    },
    {
      kind: 'OFF_PLATFORM_ACTIVITY',
      title: 'Meta activity from other businesses',
      description:
        'Review Meta’s control for using activity sent by other businesses to personalize your experience.',
      question: 'Does Meta show activity from other businesses enabled for personalization?',
      instructions:
        'In Accounts Center, look for Activity from other businesses. Meta is replacing Your activity off Meta technologies, so names and availability vary by region. If you cannot locate the setting, choose Couldn’t find it.',
      url: 'https://accountscenter.facebook.com/',
      sourceUrl:
        'https://about.fb.com/news/2026/06/better-personalization-and-changes-to-controls-for-your-activity-from-other-businesses/',
      reviewedAt: '2026-09-13',
      limitation:
        'Sign-in is required. The control’s location and availability vary by region; this link opens Accounts Center.',
    },
    {
      kind: 'OAUTH_GRANTS',
      title: 'Google connected permissions',
      description: 'Review apps and services that have access to your Google account.',
      question: 'How many connections with access to your Google account do you see?',
      instructions:
        'Open Connections, filter for access to your Google account, and choose a count band. Sign in with Google and linked accounts are separate connection types. Do not enter app names or account details.',
      url: 'https://myaccount.google.com/connections',
      sourceUrl: 'https://support.google.com/accounts/answer/13533235?hl=en',
      reviewedAt: '2026-09-13',
      limitation:
        'Sign-in is required. A connection count does not establish what data any app received.',
    },
  ]);
