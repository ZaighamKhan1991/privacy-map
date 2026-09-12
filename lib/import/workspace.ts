import { z } from 'zod';
import { catalog } from '../data/catalog';
import { discoveredId } from '../data/senders';
import { requestCompany } from '../domain/requests';
import {
  ActionStatusSchema,
  Dataset,
  Evidence,
  EvidenceSchema,
  Workspace,
  WorkspaceCompany,
} from '../domain/models';
import {
  emptyImport,
  ImportCandidate,
  ImportWorkspaceSchema,
  MAX_DOMAINS,
  signalLabels,
  signalStrength,
} from './models';

export function candidateCompanyId(candidate: ImportCandidate) {
  // Exact service-domain matches only; a parent-company domain does not inherit product policies.
  return (
    catalog.companies.find((company) => company.domain === candidate.domain)?.id ??
    discoveredId(candidate.domain)
  );
}
export function allCompanies(workspace: Workspace, data: Dataset): WorkspaceCompany[] {
  return [...data.companies, ...(workspace.imports?.discovered ?? [])];
}
export function importedEvidence(companyId: string, candidate: ImportCandidate): Evidence {
  const gmail = candidate.origin;
  return EvidenceSchema.parse({
    id: `imported-${companyId}`,
    claim: `A message from ${candidate.domain} with a ${signalLabels[candidate.signal].toLowerCase()} subject pattern ${gmail ? 'was returned by Gmail during the read you authorized' : 'appears in the mail export you provided'}.`,
    sourceKind: 'OBSERVED',
    scope: 'USER_SPECIFIC',
    isDemo: false,
    sourceTitle: gmail ? 'Gmail headers you authorized' : 'Your locally selected mail export',
    observationMethod: gmail ? 'GMAIL_API' : 'MAIL_EXPORT',
    url: null,
    excerpt: null,
    retrievedAt: candidate.importedAt,
    reviewedAt: null,
    publishedAt: null,
    product: candidate.domain,
    region: 'Not assessed',
    conditions: `${candidate.messageCount} message(s) found in this import. Strongest matching signal: ${signalLabels[candidate.signal]}.${gmail ? ` Gmail read: up to ${gmail.limit} messages from ${gmail.mailbox === 'INBOX' ? 'Inbox' : 'All mail excluding spam and trash'}. This is a bounded read, not a complete account inventory.` : ''}`,
    confidence:
      candidate.signal === 'BULK'
        ? 'UNASSESSED'
        : candidate.signal === 'SIGNUP'
          ? 'CONDITIONAL'
          : 'DIRECT',
    rationale: `${signalStrength(candidate.signal)} matching signal describes the header pattern, not sender authenticity or ownership.`,
    limitations: gmail
      ? 'A Gmail message is a trace of contact, not proof of an account with the sender, current data holding, or a transfer. Sender headers can be spoofed and messages forwarded. Only a bounded selection was read. Subjects, addresses, message IDs, and bodies are not retained.'
      : 'A message is a trace of contact in the supplied file, not proof of an account, current data holding, or a transfer. Senders can be spoofed and exports can contain forwarded or altered mail. Subjects and message bodies are not retained.',
  });
}
export function observationLabel(evidence: Evidence) {
  return evidence.observationMethod === 'GMAIL_API'
    ? 'Found through your Gmail connection'
    : 'Found in your own export';
}
export const PersonalWorkspaceSchema = z
  .object({
    companyIds: z.array(z.string()).max(MAX_DOMAINS + catalog.companies.length),
    progress: z.record(z.string(), ActionStatusSchema),
    imports: ImportWorkspaceSchema.optional(),
  })
  .strict()
  .superRefine((workspace, ctx) => {
    const fail = (message: string) => ctx.addIssue({ code: 'custom', message });
    const imports = workspace.imports ?? emptyImport();
    const known = new Set([
      ...catalog.companies.map((c) => c.id),
      ...imports.discovered.map((c) => c.id),
    ]);
    if (
      new Set(workspace.companyIds).size !== workspace.companyIds.length ||
      workspace.companyIds.some((id) => !known.has(id))
    )
      fail('Unknown or duplicate company ID.');
    for (const id of Object.keys(workspace.progress))
      if (
        !catalog.actions.some((a) => a.id === id && workspace.companyIds.includes(a.companyId)) &&
        !(requestCompany(id, workspace.companyIds) && workspace.progress[id] !== 'OPENED')
      )
        fail('Unknown or unselected action.');
    if (new Set(imports.discovered.map((c) => c.id)).size !== imports.discovered.length)
      fail('Duplicate discovered company.');
    if (
      new Set(imports.importedOnlyIds).size !== imports.importedOnlyIds.length ||
      imports.importedOnlyIds.some(
        (id) => !imports.confirmed[id] || !workspace.companyIds.includes(id),
      )
    )
      fail('Imported selections need confirmed evidence.');
    if (Object.keys(imports.confirmed).length > MAX_DOMAINS) fail('Import limit exceeded.');
    const confirmedDomains = new Set<string>();
    for (const [id, candidate] of Object.entries(imports.confirmed)) {
      if (
        candidateCompanyId(candidate) !== id ||
        !workspace.companyIds.includes(id) ||
        confirmedDomains.has(candidate.domain)
      )
        fail('Confirmed import has mismatched company.');
      confirmedDomains.add(candidate.domain);
    }
    for (const company of imports.discovered)
      if (
        imports.confirmed[company.id]?.domain !== company.domain ||
        !imports.importedOnlyIds.includes(company.id)
      )
        fail('Discovered company needs an explicit import confirmation.');
    if (
      new Set(imports.rejectedDomains).size !== imports.rejectedDomains.length ||
      imports.rejectedDomains.some((domain) => confirmedDomains.has(domain))
    )
      fail('Invalid rejection decisions.');
    const pending = imports.pending.map((c) => c.domain);
    if (
      new Set(pending).size !== pending.length ||
      pending.some(
        (domain) => confirmedDomains.has(domain) || imports.rejectedDomains.includes(domain),
      )
    )
      fail('Reviewed domains cannot remain pending.');
  });
// Preserve private import state when adopting ordinary saved catalog changes from another tab.
export function adoptSaved(
  local: Workspace,
  saved: Workspace,
  includesImports: boolean,
): Workspace {
  const localImports = local.imports;
  if (!localImports) return saved;
  if (!includesImports)
    return {
      ...saved,
      companyIds: [...new Set([...saved.companyIds, ...localImports.importedOnlyIds])],
      progress: {
        ...Object.fromEntries(
          Object.entries(local.progress).filter(([id]) => {
            const owner =
              catalog.actions.find((a) => a.id === id)?.companyId ??
              requestCompany(id, local.companyIds);
            return (
              owner &&
              localImports.importedOnlyIds.includes(owner) &&
              !saved.companyIds.includes(owner)
            );
          }),
        ),
        ...saved.progress,
      },
      imports: {
        ...localImports,
        importedOnlyIds: localImports.importedOnlyIds.filter(
          (id) => !saved.companyIds.includes(id),
        ),
        confirmed: Object.fromEntries(
          Object.entries(localImports.confirmed).filter(
            ([id]) => saved.companyIds.includes(id) || localImports.importedOnlyIds.includes(id),
          ),
        ),
      },
    };
  const imports = saved.imports ?? emptyImport();
  const reviewed = new Set([
    ...Object.values(imports.confirmed).map((c) => c.domain),
    ...imports.rejectedDomains,
  ]);
  return {
    ...saved,
    imports: {
      ...imports,
      pending: localImports.pending.filter((c) => !reviewed.has(c.domain)),
      summary: localImports.summary,
    },
  };
}
