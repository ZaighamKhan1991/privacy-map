import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { Platform, View } from 'react-native';
import { useWorkspace } from '../lib/workspace-context';
import { companyRelationships, graphNodes, validateRelationship } from '../lib/domain/graph';
import { importedEvidence, observationLabel } from '../lib/import/workspace';
import { Evidence } from '../lib/domain/models';
import {
  Avatar,
  Badge,
  Body,
  Button,
  Card,
  Empty,
  Filters,
  Heading,
  Search,
  Small,
  styles,
} from '../components/ui';
import Graph from '../components/Graph';
import EvidencePanel from '../components/EvidencePanel';
import Panel from '../components/Panel';
import { holdingGroup, holdingGroupLabels, HOLDING_DISCLAIMER } from '../lib/domain/holdings';
import {
  earlierClassifier,
  EARLIER_CLASSIFIER_CAPTION,
  inferenceSignals,
} from '../lib/import/inference';
import { BreachAttribution } from '../components/BreachCard';
import { retrievedAt } from '../lib/data/breaches';
import { RECORDS_INFERENCE_CAPTION } from '../lib/presentation/holdings';
import { InferenceBadge } from '../components/HoldingsCard';
import { knowledgeAmount, knowledgeCounts } from '../lib/presentation/knowledge';

export default function MapScreen() {
  const { view: queryView } = useLocalSearchParams<{ view?: string }>();
  const { mode } = useWorkspace();
  return (
    <MapContent
      key={`${mode}:${queryView ?? 'map'}`}
      initialView={queryView === 'list' ? 'List view' : 'Map view'}
    />
  );
}
function MapContent({ initialView }: { initialView: string }) {
  const { data, workspace, mode, companies: availableCompanies, breachChecks } = useWorkspace();
  const records = Object.values(workspace.imports?.confirmed ?? {}).some(
    (c) => c.origin?.kind === 'PASSWORD_MANAGER',
  );
  const inferenceDisclaimer = records ? RECORDS_INFERENCE_CAPTION : HOLDING_DISCLAIMER;
  const [view, setView] = useState(initialView);
  const [category, setCategory] = useState('All');
  const [query, setQuery] = useState('');
  const [holding, setHolding] = useState('All holdings');
  const [grouping, setGrouping] = useState('Holdings');
  const [focus, setFocus] = useState<string | null>(null);
  const [groupPage, setGroupPage] = useState<number | null>(null);
  const [evidence, setEvidence] = useState<Evidence | null>(null);
  const [legend, setLegend] = useState(false);
  const companies = availableCompanies.filter((c) => workspace.companyIds.includes(c.id));
  const signals = Object.fromEntries(
    Object.entries(workspace.imports?.confirmed ?? {}).map(([id, c]) => [id, inferenceSignals(c)]),
  );
  const importSources: Record<string, Evidence> = {};
  if (mode === 'personal')
    for (const [id, candidate] of Object.entries(workspace.imports?.confirmed ?? {})) {
      const source = importedEvidence(id, candidate);
      if (
        validateRelationship(
          {
            id: `import-link-${id}`,
            from: 'subject',
            to: id,
            kind: 'IMPORTED_CANDIDATE',
            evidenceId: source.id,
            isDemo: false,
          },
          [source],
          mode,
        )
      )
        importSources[id] = source;
    }
  const filtered = companies.filter(
    (c) =>
      (category === 'All' || c.category === category) &&
      c.name.toLowerCase().includes(query.trim().toLowerCase()) &&
      (mode === 'demo' ||
        grouping !== 'Holdings' ||
        holding === 'All holdings' ||
        holdingGroup(signals[c.id]) === holding),
  );
  const page =
    groupPage === null
      ? null
      : Math.min(groupPage, Math.max(0, Math.ceil(filtered.length / 10) - 1));
  const nodes = graphNodes(
    focus
      ? filtered.filter((c) => c.id === focus)
      : page !== null
        ? filtered.slice(page * 10, (page + 1) * 10)
        : companies,
    category,
    query,
    mode === 'personal' && grouping === 'Holdings'
      ? { grouping: 'holdings', signals, group: holding }
      : undefined,
  ).map((node) => ({
    ...node,
    knowledgeUnits: (node.memberIds ?? []).reduce(
      (sum, id) => sum + knowledgeAmount(signals[id]).units,
      0,
    ),
    imported: node.company
      ? !!importSources[node.company.id]
      : node.memberIds?.some((id) => !!importSources[id]),
    breached:
      mode === 'personal' && node.memberIds?.some((id) => !!breachChecks[id]?.sources.length),
  }));
  const relations = companyRelationships(filtered, data, mode);
  const focusedCompany = companies.find((c) => c.id === focus);
  return (
    <View style={styles.stack}>
      <Heading level={1}>
        {mode === 'demo' ? 'A sample footprint, connected.' : 'Your footprint, connected.'}
      </Heading>
      {mode === 'personal' &&
        Object.values(workspace.imports?.confirmed ?? {}).some(earlierClassifier) && (
          <Small>{EARLIER_CLASSIFIER_CAPTION}</Small>
        )}
      <Body muted>
        {mode === 'demo'
          ? 'A fictional relationship diagram. Start with a category, then explore a company and its evidence.'
          : 'Companies you chose to add. Solid lines show manual additions; dotted blue lines mark additions with import evidence. Neither verifies accounts or transfers.'}
      </Body>
      <View style={[styles.row, { justifyContent: 'space-between' }]}>
        <View style={styles.row}>
          {['Map view', 'List view'].map((v) => (
            <Button key={v} label={v} selected={view === v} onPress={() => setView(v)} />
          ))}
        </View>
        {mode === 'personal' && (
          <View style={[styles.stack, { maxWidth: '100%' }]}>
            {Platform.OS === 'web' && (
              <Button
                label="Import mail export"
                variant="primary"
                onPress={() => router.push('/import')}
              />
            )}
            <Button
              label="Add a reviewed company"
              variant={Platform.OS === 'web' ? 'secondary' : 'primary'}
              onPress={() => router.push('/setup')}
            />
            <Small>
              A short list of hand-reviewed companies with published policy facts and control links.
              Your own email providers are here because a mail import can never find them.
            </Small>
            {Platform.OS !== 'web' && <Small>Mail import is available in the web app.</Small>}
          </View>
        )}
      </View>
      {!companies.length ? (
        <Empty title="Your map starts with one company">
          Add a company you use or import mail to start investigating possible holdings and company
          breach history. Personal scores stay unassessed.
        </Empty>
      ) : (
        <>
          <Search
            value={query}
            onChange={(q) => {
              setQuery(q);
              setFocus(null);
              setGroupPage(null);
            }}
          />
          <Filters
            options={['All', ...new Set(companies.map((c) => c.category))]}
            value={category}
            onChange={(c) => {
              setCategory(c);
              setFocus(null);
              setGroupPage(null);
            }}
          />
          {mode === 'personal' && (
            <>
              <Filters
                label="Map grouping"
                options={['Holdings', 'Category']}
                value={grouping}
                onChange={(value) => {
                  setGrouping(value);
                  setHolding('All holdings');
                  setFocus(null);
                  setGroupPage(null);
                }}
              />
              <InferenceBadge records={records} />
              {grouping === 'Holdings' && (
                <Filters
                  label="Group by possible holdings"
                  options={['All holdings', ...Object.values(holdingGroupLabels)]}
                  value={
                    holding === 'All holdings'
                      ? holding
                      : holdingGroupLabels[holding as keyof typeof holdingGroupLabels]
                  }
                  onChange={(value) => {
                    setHolding(
                      Object.entries(holdingGroupLabels).find(
                        ([, label]) => label === value,
                      )?.[0] ?? 'All holdings',
                    );
                    setFocus(null);
                    setGroupPage(null);
                  }}
                />
              )}
              <Small>
                Thicker lines mean more inferred holdings, not greater certainty. Exact counts
                appear in the accessible list.
              </Small>
              <Small>
                {inferenceDisclaimer} Groups prioritize postal address, then billing, account, and
                email clues; a company can have other inferred holdings shown in its details.
              </Small>
              <Small>
                Basis: shipping subjects suggest a postal address; receipts suggest billing details;
                reset, signup, or policy-change subjects suggest an account; sender traces suggest
                an email address. {records && 'A saved login suggests an account. '}
                Without imported evidence, no holding is inferred.
              </Small>
              <BreachAttribution date={retrievedAt} />
            </>
          )}
          <Small>
            {filtered.length} of {companies.length} companies shown
            {focus ? ' · One company focused in the diagram' : ''}
          </Small>
          {view === 'Map view' && nodes.some((n) => n.company === null) && (
            <Small>
              Grouped into {nodes.length}{' '}
              {mode === 'personal' && grouping === 'Holdings'
                ? 'possible-holdings groups'
                : 'categories'}{' '}
              because more than 10 companies match. Select a group to see its companies.
            </Small>
          )}
          <View style={styles.row}>
            <Badge>
              {mode === 'demo'
                ? '– – Sample observed relationship'
                : '━━ Added by you · · · Import evidence attached'}
            </Badge>
            <Button label="Relationship legend" variant="quiet" onPress={() => setLegend(true)} />
          </View>
          {!filtered.length && (
            <Empty title="No matching companies">
              Clear the search or choose another category to see your companies.
            </Empty>
          )}
          {view === 'Map view' && filtered.length > 0 && (
            <Card style={{ padding: 12 }}>
              <Graph
                nodes={nodes}
                mode={mode}
                onSelect={(n) => {
                  if (n.company) setFocus(n.company.id);
                  else {
                    if (n.group) setHolding(n.group);
                    else setCategory(n.category);
                    setGroupPage(0);
                  }
                }}
                onReset={() => {
                  setFocus(null);
                  setGroupPage(null);
                  setQuery('');
                  setCategory('All');
                  setHolding('All holdings');
                  setGrouping('Holdings');
                }}
              />
            </Card>
          )}
          {view === 'Map view' && page !== null && !focus && (
            <View style={styles.stack}>
              <Small>
                Inside this group · Companies {page * 10 + 1}–
                {Math.min((page + 1) * 10, filtered.length)} of {filtered.length}
              </Small>
              <View style={styles.row}>
                <Button
                  label="Previous companies"
                  disabled={page === 0}
                  onPress={() => setGroupPage(page - 1)}
                />
                <Button
                  label="Next companies"
                  disabled={(page + 1) * 10 >= filtered.length}
                  onPress={() => setGroupPage(page + 1)}
                />
                <Button
                  label="All groups"
                  onPress={() => {
                    setGroupPage(null);
                    setHolding('All holdings');
                    setCategory('All');
                  }}
                />
              </View>
            </View>
          )}
          {view === 'Map view' && focusedCompany && (
            <Card>
              <Badge>Focused company</Badge>
              <Heading>{focusedCompany.name}</Heading>
              <Body muted>
                {mode === 'demo'
                  ? 'A sample observation connects this fictional company to the example subject.'
                  : 'You added this company; no personal transfer was established.'}
              </Body>
              <Button
                label="Open company details"
                variant="primary"
                onPress={() => router.push(`/company/${focusedCompany.id}`)}
              />
              <Button label="Show all companies in diagram" onPress={() => setFocus(null)} />
            </Card>
          )}
          <Heading>
            {view === 'Map view' ? 'Relationships · accessible list' : 'Companies & relationships'}
          </Heading>
          <Small>
            {mode === 'demo'
              ? 'Dashed lines are sample observations only. Broker observations do not establish an upstream transfer.'
              : 'Every company was added by you. An import-source badge identifies the supplied evidence. Groups can contain both sources; expand them to inspect each company. Policy statements stay separate in company details.'}
          </Small>
          {relations.map(({ company: c, evidence: source }) => (
            <Card key={c.id} style={{ padding: 20 }}>
              <View style={[styles.row, { flexWrap: 'nowrap' }]}>
                <Avatar name={c.name} />
                <View style={styles.grow}>
                  <Heading level={3}>{c.name}</Heading>
                  <Small>
                    {c.category} · {c.domain}
                  </Small>
                </View>
              </View>
              <View style={styles.row}>
                <Badge demo={mode === 'demo'}>
                  {mode === 'demo'
                    ? 'Sample subject – – company · Example'
                    : 'Your list ━━ company · Added by you'}
                </Badge>
                {importSources[c.id] && <Badge>{observationLabel(importSources[c.id]!)}</Badge>}
                {mode === 'personal' && <Small>{knowledgeCounts(signals[c.id])}</Small>}
                {mode === 'personal' && (
                  <Small>
                    {breachChecks[c.id]?.sources.length
                      ? '◇ Company breach report in the bundled list · your inclusion is unknown'
                      : 'No exact breach-list match · personal inclusion not checked'}
                  </Small>
                )}
              </View>
              <View style={styles.row}>
                <Button label={`Open ${c.name}`} onPress={() => router.push(`/company/${c.id}`)} />
                <Button
                  label={`View relationship: ${c.name}`}
                  variant="quiet"
                  onPress={() => setEvidence(source)}
                />
                {importSources[c.id] && (
                  <Button
                    label={`View import evidence: ${c.name}`}
                    onPress={() => setEvidence(importSources[c.id]!)}
                  />
                )}
              </View>
            </Card>
          ))}
        </>
      )}
      {legend && (
        <Panel title="How to read the relationships" onClose={() => setLegend(false)}>
          <Body>
            These lines describe different kinds of evidence, not the movement of your personal
            data.
          </Body>
          <Body>━━ Added by you: a self-reported company selection.</Body>
          <Body>
            Line width counts inferred holdings: Likely contributes twice as much as Possible. A
            thicker line means more inferred holdings, not greater certainty. Width is capped for
            legibility; the accessible list gives the exact counts. No inferred holdings is unknown,
            not safe.
          </Body>
          <Body>
            Ownership details are on company pages. Public website requests appear in a separate
            company section. Neither is a personal data-transfer edge.
          </Body>
          <Body>
            · · · Blue dotted line: you confirmed a domain from your mail or saved-login file.
            Selection and import evidence stay separate. The source is named in company details; it
            does not verify current account ownership, data holdings, or transfers.
          </Body>
          <Body>
            – – Sample observed: an authored observation in the fictional scenario. No real scanning
            took place.
          </Body>
          <Body>
            · · · Company-declared practice: a general policy statement, shown only in a separate
            company detail layer. It is not a verified personal transfer.
          </Body>
          <Body>
            ? Unknown / not assessed: insufficient evidence. No transfer line is inferred from a
            missing result.
          </Body>
          <Small>
            The map has no “sold to” or “trained on” edges. Generic partners are categories; no
            named recipient is invented.
          </Small>
          {mode === 'personal' && (
            <>
              <Body>
                ◇ Brown outline: a company-domain breach report appears in the bundled list. It does
                not establish that your information was included. Unverified reports are labeled in
                company details.
              </Body>
              <Body>
                {inferenceDisclaimer} Holding groups describe estimates, not data transfers. A
                dotted group line means at least one member has import evidence; expand it to
                inspect each member.
              </Body>
              <BreachAttribution date={retrievedAt} />
            </>
          )}
        </Panel>
      )}
      {evidence && <EvidencePanel evidence={evidence} onClose={() => setEvidence(null)} />}
    </View>
  );
}
