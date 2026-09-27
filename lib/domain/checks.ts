import { z } from 'zod';
import { AuditReportsSchema, AuditReport } from './self-audit';

export const CheckIdSchema = z.enum([
  'FILE_IMPORT',
  'GMAIL_READ',
  'TAKEOUT_ARCHIVE',
  'PASSWORD_MANAGER',
  'BREACH_CATALOG',
  'POLICY_REVIEW',
  'DSAR_GOOGLE',
  'DSAR_META',
  'DSAR_APPLE',
  'AD_PROFILE',
  'OFF_PLATFORM_ACTIVITY',
  'OAUTH_GRANTS',
  'BROKER_SEARCH',
]);
export type CheckId = z.infer<typeof CheckIdSchema>;
export const AppCheckIdSchema = CheckIdSchema.extract([
  'FILE_IMPORT',
  'GMAIL_READ',
  'TAKEOUT_ARCHIVE',
  'PASSWORD_MANAGER',
  'BREACH_CATALOG',
]);
const definition = z
  .object({
    id: CheckIdSchema,
    label: z.string().min(1),
    description: z.string().min(1),
    defaultState: z.literal('NOT_RUN'),
  })
  .strict();
export const checkRegistry = z
  .array(definition)
  .length(13)
  .parse(
    [
      ['FILE_IMPORT', 'Mail export', 'Find sender-domain clues in a mail file you choose.'],
      [
        'GMAIL_READ',
        'Gmail headers',
        'Find sender-domain clues in an explicitly authorized, limited Gmail read.',
      ],
      [
        'TAKEOUT_ARCHIVE',
        'Google Takeout',
        'Inspect supported exported categories and connected apps; never browsing history or passwords.',
      ],
      [
        'PASSWORD_MANAGER',
        'Saved logins',
        'Find site domains in an explicitly chosen password CSV, without keeping credentials.',
      ],
      [
        'BREACH_CATALOG',
        'Company breach history',
        'Compare selected company domains with the bundled public breach list; personal inclusion stays unknown.',
      ],
      [
        'POLICY_REVIEW',
        'Policy review',
        'Review company-published practices and their applicability; this does not verify personal holdings.',
      ],
      [
        'DSAR_GOOGLE',
        'Google data request',
        'Review a response to a formal access request to Google.',
      ],
      ['DSAR_META', 'Meta data request', 'Review a response to a formal access request to Meta.'],
      [
        'DSAR_APPLE',
        'Apple data request',
        'Review a response to a formal access request to Apple.',
      ],
      [
        'AD_PROFILE',
        'Advertising profile',
        'Report whether Google personalized ads are enabled; the app cannot inspect this setting.',
      ],
      [
        'OFF_PLATFORM_ACTIVITY',
        'Off-platform activity',
        'Report Meta’s setting for activity from other businesses; names and availability vary by region.',
      ],
      [
        'OAUTH_GRANTS',
        'Connected account permissions',
        'Review a current list of apps with account access; an archive may be out of date.',
      ],
      [
        'BROKER_SEARCH',
        'Data broker search',
        'Look for personal listings with inspectable sources and identity matching.',
      ],
    ].map(([id, label, description]) => ({ id, label, description, defaultState: 'NOT_RUN' })),
  );

export const CheckRunSchema = z
  .object({
    id: AppCheckIdSchema,
    state: z.literal('RUN'),
    runAt: z.iso.date(),
  })
  .strict();
export const CheckRunsSchema = z
  .array(CheckRunSchema)
  .max(5)
  .refine((runs) => new Set(runs.map((r) => r.id)).size === runs.length, 'Duplicate check.')
  .transform((runs) =>
    [...runs].sort(
      (a, b) => CheckIdSchema.options.indexOf(a.id) - CheckIdSchema.options.indexOf(b.id),
    ),
  );
export type CheckRun = z.infer<typeof CheckRunSchema>;
export function recordCheck(runs: CheckRun[] = [], id: CheckRun['id'], runAt: string): CheckRun[] {
  return CheckRunsSchema.parse([...runs.filter((r) => r.id !== id), { id, state: 'RUN', runAt }]);
}
export function workspaceChecks(runs: CheckRun[] = [], reports: AuditReport[] = []) {
  const valid = CheckRunsSchema.parse(runs);
  const reported = AuditReportsSchema.parse(reports);
  return checkRegistry.map((check) => {
    const run = valid.find((r) => r.id === check.id);
    const report = reported.find((r) => r.kind === check.id);
    return {
      ...check,
      state:
        run?.state ??
        (report && report.answer !== 'COULD_NOT_FIND'
          ? ('USER_REPORTED' as const)
          : check.defaultState),
      runAt: run?.runAt ?? null,
      report,
    };
  });
}
