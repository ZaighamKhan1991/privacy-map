import { z } from 'zod';
import { isDomain } from '../data/senders';
import type { Dataset, PrivacyAction, WorkspaceCompany } from './models';

export const RequestKindSchema = z.enum(['ACCESS', 'DELETE']);
export type RequestKind = z.infer<typeof RequestKindSchema>;
export const requestId = (companyId: string, kind: RequestKind) =>
  `request-${kind.toLowerCase()}-${companyId}`;
export function requestCompany(actionId: string, companyIds: string[]) {
  return companyIds.find((id) =>
    RequestKindSchema.options.some((kind) => requestId(id, kind) === actionId),
  );
}
export const RequestActionSchema = z
  .object({
    id: z.string(),
    companyId: z.string().min(1),
    companyName: z.string().min(1),
    domain: z.string().refine(isDomain),
    requestKind: RequestKindSchema,
    sourceKind: z.literal('GENERATED_TEMPLATE'),
    isDemo: z.literal(false),
    title: z.string(),
  })
  .strict()
  .refine((a) => a.id === requestId(a.companyId, a.requestKind));
export type RequestAction = z.infer<typeof RequestActionSchema>;
export type WorkspaceAction = PrivacyAction | RequestAction;
export function generatedRequests(company: WorkspaceCompany): RequestAction[] {
  if (company.isDemo) return [];
  return RequestKindSchema.options.map((requestKind) =>
    RequestActionSchema.parse({
      id: requestId(company.id, requestKind),
      companyId: company.id,
      companyName: company.name,
      domain: company.domain,
      requestKind,
      sourceKind: 'GENERATED_TEMPLATE',
      isDemo: false,
      title: requestKind === 'ACCESS' ? 'Request your data' : 'Request deletion',
    }),
  );
}
export function workspaceActions(companies: WorkspaceCompany[], data: Dataset): WorkspaceAction[] {
  return [
    ...data.actions.filter((a) => companies.some((c) => c.id === a.companyId)),
    ...companies.flatMap(generatedRequests),
  ];
}
export function requestText(input: RequestAction) {
  const action = RequestActionSchema.parse(input);
  const subject =
    action.requestKind === 'ACCESS'
      ? 'Personal data access request'
      : 'Personal data deletion request';
  const request =
    action.requestKind === 'ACCESS'
      ? 'Please confirm whether you process personal information about me and provide a copy, with the purposes, categories, sources, recipients or recipient categories, and retention periods or criteria. Where applicable, I am exercising my access rights under GDPR Article 15, or alternatively my rights to know and access under the CCPA.'
      : 'Please delete personal information about me where applicable. I am exercising my erasure rights under GDPR Article 17, or alternatively my deletion rights under the CCPA, where those laws apply. If an exception or other lawful retention requirement applies, please explain the basis, the information retained, and its retention period.';
  const body = `To the privacy team at ${action.domain},\n\n${request}\n\nName: [YOUR FULL NAME]\nAccount email: [THE EMAIL ADDRESS YOU USE WITH THEM]\n\nPlease explain any necessary identity verification through your official, secure process and respond using your applicable request procedure and time limits. If this is not the correct request channel, please direct me to it.\n\nThank you,\n[YOUR FULL NAME]`;
  return { subject, body, recipient: `privacy@${action.domain}` };
}
export function requestMailto(action: RequestAction) {
  const { recipient, subject, body } = requestText(action);
  return `mailto:${recipient}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
