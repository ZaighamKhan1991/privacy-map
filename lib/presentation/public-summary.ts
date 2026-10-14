import type { Dataset, Workspace, WorkspaceCompany } from '../domain/models';
import type { CompanyBreachCheck } from '../domain/breaches';
import { requestId } from '../domain/requests';

export const MAIL_LIST_CAPTION =
  'These are companies that sent you mail. That is a trace of contact, not proof you have an account.';
export const PUBLIC_RECORD_CAPTION =
  'Nothing here is a score. A company missing from these lists is missing information, not a clean bill.';
export function publicSummary(
  workspace: Workspace,
  companies: WorkspaceCompany[],
  data: Dataset,
  checks: Record<string, CompanyBreachCheck>,
) {
  const selected = companies.filter((c) => workspace.companyIds.includes(c.id));
  const incidents = selected
    .flatMap((c) => (checks[c.id]?.sources ?? []).map((s) => ({ company: c, record: s.record })))
    .sort(
      (a, b) =>
        b.record.breachDate.localeCompare(a.record.breachDate) ||
        a.company.domain.localeCompare(b.company.domain) ||
        a.record.name.localeCompare(b.record.name),
    );
  const mail = selected.filter((c) => {
    const candidate = workspace.imports?.confirmed[c.id];
    return candidate && candidate.origin?.kind !== 'PASSWORD_MANAGER';
  }).length;
  const reviewed = selected.filter((c) =>
    data.facts.some((f) => f.companyId === c.id && f.value !== 'Unknown'),
  ).length;
  const done = selected.filter(
    (c) => workspace.progress[requestId(c.id, 'ACCESS')] === 'DONE',
  ).length;
  const verified = incidents.filter((i) => i.record.isVerified).length;
  const years = incidents.map((i) => i.record.breachDate.slice(0, 4)).sort();
  const matched = new Set(incidents.map((i) => i.company.id)).size;
  const n = selected.length;
  return {
    selected,
    incidents,
    mail,
    reviewed,
    done,
    framing:
      n > 0 && mail === n
        ? MAIL_LIST_CAPTION
        : 'This is your selected company list. Mail traces, saved logins and manual additions do not verify accounts.',
    heading: `Of the ${n} ${n === 1 ? 'company' : 'companies'} ${n > 0 && mail === n ? 'that sent you mail' : 'on your list'}:`,
    breach: `${matched} ${matched === 1 ? 'appears' : 'appear'} in the public breach list — ${incidents.length} ${incidents.length === 1 ? 'report' : 'reports'}${years.length ? ` dated ${years[0]}${years[0] === years.at(-1) ? '' : `–${years.at(-1)}`}` : ''}. ${verified} publisher-verified; ${incidents.length - verified} unverified.`,
    policies: `${reviewed} ${reviewed === 1 ? 'has' : 'have'} selected policy facts reviewed here; ${n - reviewed} ${n - reviewed === 1 ? 'lacks' : 'lack'} reviewed policy information.`,
    requests: `${done} ${done === 1 ? 'company has' : 'companies have'} a data-access request marked Done by you. Sending and replies are not verified.`,
    provenance: `${mail} ${mail === 1 ? 'is' : 'are'} here from confirmed mail records; ${n - mail} ${n - mail === 1 ? 'lacks' : 'lack'} mail evidence.`,
  };
}
export type PublicIncident = ReturnType<typeof publicSummary>['incidents'][number];
