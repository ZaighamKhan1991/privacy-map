import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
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
import { BreachAttribution } from '../components/BreachCard';
import { retrievedAt } from '../lib/data/breaches';
import { InferenceBadge } from '../components/HoldingsCard';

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
  const [view, setView] = useState(initialView);
  const [category, setCategory] = useState('All');
  const [query, setQuery] = useState('');
  const [holding, setHolding] = useState('All holdings');
  const [focus, setFocus] = useState<string | null>(null);
  const [evidence, setEvidence] = useState<Evidence | null>(null);
  const [legend, setLegend] = useState(false);
  const companies = availableCompanies.filter((c) => workspace.companyIds.includes(c.id));
  const signals = Object.fromEntries(
    Object.entries(workspace.imports?.confirmed ?? {}).map(([id, c]) => [
      id,
      c.signals ?? [c.signal],
    ]),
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
      (mode === 'demo' || holding === 'All holdings' || holdingGroup(signals[c.id]) === holding),
  );
  const nodes = graphNodes(
    focus ? filtered.filter((c) => c.id === focus) : companies,
    category,
    query,
    mode === 'personal' ? { grouping: 'holdings', signals, group: holding } : undefined,
  ).map((node) => ({
    ...node,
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
      <Body muted>
        {mode === 'demo'
          ? 'A fictional relationship diagram. Start with a category, then explore a company and its evidence.'
          : 'Companies you chose to add. Solid lines show manual additions; dotted blue lines mark additions with mail evidence. Neither verifies accounts or transfers.'}
      </Body>
      <View style={[styles.row, { justifyContent: 'space-between' }]}>
        <View style={styles.row}>
          {['Map view', 'List view'].map((v) => (
            <Button key={v} label={v} selected={view === v} onPress={() => setView(v)} />
          ))}
        </View>
        {mode === 'personal' && (
          <View style={[styles.row, { maxWidth: '100%' }]}>
            <Button
              label="Add or remove companies"
              variant="primary"
              onPress={() => router.push('/setup')}
            />
            <Button label="Import mail export" onPress={() => router.push('/import')} />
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
            }}
          />
          <Filters
            options={['All', ...new Set(companies.map((c) => c.category))]}
            value={category}
            onChange={(c) => {
              setCategory(c);
              setFocus(null);
            }}
          />
          {mode === 'personal' && (
            <>
              <InferenceBadge />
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
                    Object.entries(holdingGroupLabels).find(([, label]) => label === value)?.[0] ??
                      'All holdings',
                  );
                  setFocus(null);
                }}
              />
              <Small>
                {HOLDING_DISCLAIMER} Groups prioritize postal address, then billing, account, and
                email clues; a company can have other inferred holdings shown in its details.
              </Small>
              <Small>
                Basis: shipping subjects suggest a postal address; receipts suggest billing details;
                reset, signup, or policy-change subjects suggest an account; sender traces suggest
                an email address. No mail evidence means no holding is inferred.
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
              {mode === 'personal' ? 'possible-holdings groups' : 'categories'} because more than 10
              companies match. Select a group to see its companies.
            </Small>
          )}
          <View style={styles.row}>
            <Badge>
              {mode === 'demo'
                ? '– – Sample observed relationship'
                : '━━ Added by you · · · Mail evidence attached'}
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
                    if (n.count > 10) setView('List view');
                  }
                }}
                onReset={() => {
                  setFocus(null);
                  setQuery('');
                  setCategory('All');
                  setHolding('All holdings');
                }}
              />
            </Card>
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
              : 'Every company was added by you. A mail-source badge means a sender trace is attached. Groups can contain both sources; expand them to inspect each company. Policy statements stay separate in company details.'}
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
            · · · Blue dotted line: you confirmed a sender-domain suggestion from a mail export or
            an authorized Gmail read. The manual selection and import evidence stay separate. A
            message is a trace of contact, not proof of an account, current data holding, or
            transfer.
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
                {HOLDING_DISCLAIMER} Holding groups describe estimates, not data transfers. A dotted
                group line means at least one member has mail evidence; expand it to inspect each
                member.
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
