import {
  Category,
  WorkspaceCompany,
  Dataset,
  Evidence,
  Mode,
  PolicyFact,
  Relationship,
  RelationshipSchema,
} from './models';
import { holdingGroup, holdingGroupLabels } from './holdings';
import type { Signal } from '../import/models';

export function addedEvidence(company: WorkspaceCompany): Evidence {
  return {
    id: `added-${company.id}`,
    claim: `You added ${company.name} to this workspace.`,
    sourceKind: 'USER_REPORTED',
    scope: 'USER_SPECIFIC',
    sourceTitle: 'Your explicit company selection',
    url: null,
    excerpt: null,
    retrievedAt: null,
    reviewedAt: null,
    publishedAt: null,
    product: company.name,
    region: 'Not assessed',
    conditions: null,
    confidence: 'DIRECT',
    rationale: 'The selection itself is known; an account or data holding is not verified.',
    limitations:
      'This is a self-report, not evidence of an account, a particular data category, or a transfer.',
    isDemo: false,
  };
}
export function validateRelationship(
  input: unknown,
  evidence: Evidence[],
  mode: Mode,
  facts: PolicyFact[] = [],
): Relationship | null {
  const result = RelationshipSchema.safeParse(input);
  if (!result.success) return null;
  const r = result.data;
  const source = evidence.find((e) => e.id === r.evidenceId);
  if (!source || r.isDemo !== (mode === 'demo') || source.isDemo !== r.isDemo) return null;
  if (
    r.kind === 'IMPORTED_CANDIDATE' &&
    (mode !== 'personal' ||
      r.from !== 'subject' ||
      r.isDemo ||
      source.sourceKind !== 'OBSERVED' ||
      source.scope !== 'USER_SPECIFIC' ||
      source.id !== `imported-${r.to}` ||
      source.url !== null ||
      source.excerpt !== null ||
      !source.retrievedAt)
  )
    return null;
  if (
    r.kind === 'USER_ADDED' &&
    (r.from !== 'subject' ||
      source.sourceKind !== 'USER_REPORTED' ||
      source.scope !== 'USER_SPECIFIC' ||
      source.id !== `added-${r.to}`)
  )
    return null;
  if (
    r.kind === 'SAMPLE_OBSERVED' &&
    (r.from !== 'subject' ||
      !r.isDemo ||
      source.scope !== 'USER_SPECIFIC' ||
      source.id !== `${r.to}-relationship`)
  )
    return null;
  if (
    r.kind === 'POLICY_DECLARED' &&
    (r.from === 'subject' ||
      source.scope !== 'GENERAL_POLICY' ||
      !['Advertising partners', 'Service providers'].includes(r.to) ||
      !source.id.startsWith(`${r.from}-`) ||
      !['SIMULATED', 'OFFICIAL_POLICY'].includes(source.sourceKind))
  )
    return null;
  if (
    r.kind === 'POLICY_DECLARED' &&
    !facts.some(
      (f) =>
        f.companyId === r.from &&
        f.evidenceId === r.evidenceId &&
        f.recipientCategory === r.to &&
        ['Yes', 'Conditional'].includes(f.value),
    )
  )
    return null;
  if (r.kind === 'UNKNOWN' && source.confidence !== 'UNASSESSED') return null;
  return r;
}
export function companyRelationships(companies: WorkspaceCompany[], data: Dataset, mode: Mode) {
  return companies
    .map((c) => {
      const source =
        mode === 'demo'
          ? data.evidence.find((e) => e.id === `${c.id}-relationship`)!
          : addedEvidence(c);
      const relationship = validateRelationship(
        {
          id: `relationship-${c.id}`,
          from: 'subject',
          to: c.id,
          kind: mode === 'demo' ? 'SAMPLE_OBSERVED' : 'USER_ADDED',
          evidenceId: source.id,
          isDemo: mode === 'demo',
        },
        [source],
        mode,
      );
      return { company: c, evidence: source, relationship };
    })
    .filter((r) => r.relationship !== null);
}
export type GraphNode = {
  id: string;
  label: string;
  category: Category | 'Unknown';
  count: number;
  company: WorkspaceCompany | null;
  imported?: boolean;
  knowledgeUnits?: number;
  breached?: boolean;
  group?: string;
  memberIds?: string[];
  x: number;
  y: number;
};
export function graphNodes(
  companies: WorkspaceCompany[],
  category: string = 'All',
  query = '',
  options?: { grouping: 'holdings'; signals: Record<string, Signal[]>; group: string },
): GraphNode[] {
  const filtered = companies.filter(
    (c) =>
      (category === 'All' || c.category === category) &&
      c.name.toLowerCase().includes(query.trim().toLowerCase()) &&
      (!options ||
        options.group === 'All holdings' ||
        holdingGroup(options.signals[c.id]) === options.group),
  );
  const nodes: Omit<GraphNode, 'x' | 'y'>[] =
    filtered.length <= 10
      ? filtered.map((c) => ({
          id: c.id,
          label: c.name,
          category: c.category,
          count: 1,
          company: c,
          memberIds: [c.id],
        }))
      : options
        ? [...new Set(filtered.map((c) => holdingGroup(options.signals[c.id])))].map((group) => ({
            id: `holding-${group}`,
            label: holdingGroupLabels[group],
            category: 'Unknown' as const,
            group,
            count: filtered.filter((c) => holdingGroup(options.signals[c.id]) === group).length,
            memberIds: filtered
              .filter((c) => holdingGroup(options.signals[c.id]) === group)
              .map((c) => c.id),
            company: null,
          }))
        : [...new Set(filtered.map((c) => c.category))].map((cat) => ({
            id: `group-${cat}`,
            label: cat,
            category: cat,
            count: filtered.filter((c) => c.category === cat).length,
            company: null,
            memberIds: filtered.filter((c) => c.category === cat).map((c) => c.id),
          }));
  // Two spacious columns; graph remains stable and node hit targets remain legible.
  return nodes.map((node, index) => {
    const half = Math.ceil(nodes.length / 2);
    const left = index < half;
    const row = left ? index : index - half;
    const count = left ? half : nodes.length - half;
    return { ...node, x: left ? 128 : 572, y: count === 1 ? 0.5 : row / (count - 1) };
  });
}

export const MIN_GRAPH_EDGE = 24;
export function graphLayout(width: number, nodeCount: number, nodeHeight = 70) {
  const subjectDiameter = width < 500 ? 48 : 70;
  const edgePadding = 6;
  // Reserve a visible relationship on each side before allocating node width.
  const nodeWidth = Math.min(
    168,
    nodeCount === 1
      ? width - subjectDiameter - MIN_GRAPH_EDGE - 2 * edgePadding
      : width / 2 - subjectDiameter / 2 - MIN_GRAPH_EDGE - edgePadding,
  );
  // A lone relationship can use both halves, keeping long names readable on small screens.
  const pairStart = (width - nodeWidth - MIN_GRAPH_EDGE - subjectDiameter) / 2;
  const side = nodeCount === 1 ? pairStart + nodeWidth / 2 : edgePadding + nodeWidth / 2;
  const subjectX =
    nodeCount === 1 ? pairStart + nodeWidth + MIN_GRAPH_EDGE + subjectDiameter / 2 : width / 2;
  const rows = Math.max(1, Math.ceil(nodeCount / 2));
  const verticalPadding = 16;
  const rowGap = 24;
  const height = Math.max(180, rows * nodeHeight + (rows - 1) * rowGap + 2 * verticalPadding);
  return {
    subjectDiameter,
    subjectX,
    nodeWidth,
    height,
    side,
    trackStart: verticalPadding + nodeHeight / 2,
    trackLength: height - 2 * verticalPadding - nodeHeight,
  };
}
