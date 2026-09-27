import { z } from 'zod';
import { CompanySchema, HttpsUrlSchema, WorkspaceCompany } from './models';

const reviewSchema = z
  .object({
    companyId: z.string().min(1),
    domain: z.string().min(1),
    parent: z.string().min(1),
    sourceUrl: HttpsUrlSchema,
    sourceTitle: z.string().min(1),
    excerpt: z.string().min(1).max(200),
    reviewedAt: z.iso.date(),
    limitation: z.string().min(1),
  })
  .strict();
// Reviewed support for a small subset of existing catalog parent labels only.
// This is not a general domain-to-owner lookup or a personal data-sharing dataset.
export const ownershipReviews = z.array(reviewSchema).parse([
  {
    companyId: 'gmail',
    domain: 'gmail.com',
    parent: 'Google',
    sourceUrl: 'https://about.google/products/',
    sourceTitle: 'Google products',
    excerpt: 'Gmail',
    reviewedAt: '2026-09-13',
    limitation:
      'Product-brand parent, not the ultimate holding company or your account’s legal controller.',
  },
  {
    companyId: 'outlook',
    domain: 'outlook.com',
    parent: 'Microsoft',
    sourceUrl:
      'https://www.microsoft.com/en-us/microsoft-365/outlook/email-and-calendar-software-microsoft-outlook',
    sourceTitle: 'Microsoft Outlook product page',
    excerpt: 'Microsoft 365 apps',
    reviewedAt: '2026-09-13',
    limitation:
      'Outlook is listed as a Microsoft product. This does not identify the controller for a particular account.',
  },
  {
    companyId: 'linkedin',
    domain: 'linkedin.com',
    parent: 'Microsoft',
    sourceUrl:
      'https://www.microsoft.com/content/dam/microsoft/mscle/documents/presentations/Microsoft_DMA_Compliance_Report_LinkedIn_Section_2_Annex.pdf',
    sourceTitle: 'Microsoft LinkedIn DMA compliance report',
    excerpt: 'LinkedIn is a Microsoft subsidiary',
    reviewedAt: '2026-09-13',
    limitation:
      'The report describes corporate ownership; ownership does not establish a personal data disclosure.',
  },
]);
export function reviewedOwner(company: WorkspaceCompany) {
  if (company.isDemo || 'reviewed' in company || !CompanySchema.safeParse(company).success)
    return null;
  return (
    ownershipReviews.find(
      (r) =>
        r.companyId === company.id && r.domain === company.domain && r.parent === company.parent,
    ) ?? null
  );
}
export const OWNER_UNKNOWN = 'Owner not reviewed';
export function ownershipGroups(companies: WorkspaceCompany[]) {
  const groups = new Map<string, WorkspaceCompany[]>();
  for (const c of companies) {
    const owner = reviewedOwner(c)?.parent ?? OWNER_UNKNOWN;
    groups.set(owner, [...(groups.get(owner) ?? []), c]);
  }
  return [...groups.entries()].map(([owner, members]) => ({ owner, members }));
}
