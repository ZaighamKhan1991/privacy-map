import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { useWorkspace } from '../lib/workspace-context';
import { companyRelationships, graphNodes } from '../lib/domain/graph';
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
  const { data, workspace, mode } = useWorkspace();
  const [view, setView] = useState(initialView);
  const [category, setCategory] = useState('All');
  const [query, setQuery] = useState('');
  const [focus, setFocus] = useState<string | null>(null);
  const [evidence, setEvidence] = useState<Evidence | null>(null);
  const [legend, setLegend] = useState(false);
  const companies = data.companies.filter((c) => workspace.companyIds.includes(c.id));
  const filtered = companies.filter(
    (c) =>
      (category === 'All' || c.category === category) &&
      c.name.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const nodes = graphNodes(
    focus ? filtered.filter((c) => c.id === focus) : companies,
    category,
    query,
  );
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
          : 'A relationship diagram of companies you added. Lines mean “Added by you”; they do not verify accounts or transfers.'}
      </Body>
      <View style={[styles.row, { justifyContent: 'space-between' }]}>
        <View style={styles.row}>
          {['Map view', 'List view'].map((v) => (
            <Button key={v} label={v} selected={view === v} onPress={() => setView(v)} />
          ))}
        </View>
        {mode === 'personal' && (
          <Button
            label="Add or remove companies"
            variant="primary"
            onPress={() => router.push('/setup')}
          />
        )}
      </View>
      {!companies.length ? (
        <Empty title="Your map starts with one company">
          Add a company you use. No personal exposure results or scores are available in this
          version.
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
          <Small>
            {filtered.length} of {companies.length} companies shown
            {focus ? ' · One company focused in the diagram' : ''}
          </Small>
          {view === 'Map view' && nodes.some((n) => n.company === null) && (
            <Small>
              Grouped into {nodes.length} categories because more than 10 companies match. Select a
              category to see its companies.
            </Small>
          )}
          <View style={styles.row}>
            <Badge>
              {mode === 'demo' ? '– – Sample observed relationship' : '━━ Added by you'}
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
                onSelect={(n) => (n.company ? setFocus(n.company.id) : setCategory(n.category))}
                onReset={() => {
                  setFocus(null);
                  setQuery('');
                  setCategory('All');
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
              : 'Solid lines represent your manual selections. Policy statements are shown separately inside company details.'}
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
              </View>
              <View style={styles.row}>
                <Button label={`Open ${c.name}`} onPress={() => router.push(`/company/${c.id}`)} />
                <Button
                  label={`View relationship: ${c.name}`}
                  variant="quiet"
                  onPress={() => setEvidence(source)}
                />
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
        </Panel>
      )}
      {evidence && <EvidencePanel evidence={evidence} onClose={() => setEvidence(null)} />}
    </View>
  );
}
