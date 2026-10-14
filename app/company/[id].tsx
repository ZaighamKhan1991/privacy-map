import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { useWorkspace } from '../../lib/workspace-context';
import { addedEvidence, validateRelationship } from '../../lib/domain/graph';
import { MAX_DOMAINS } from '../../lib/import/models';
import { importedEvidence, observationLabel } from '../../lib/import/workspace';
import { CategorySchema, Evidence } from '../../lib/domain/models';
import {
  Avatar,
  Badge,
  Body,
  Button,
  Card,
  Empty,
  Filters,
  Heading,
  Small,
  styles,
} from '../../components/ui';
import EvidencePanel from '../../components/EvidencePanel';
import TaskCard from '../../components/TaskCard';
import HoldingsCard from '../../components/HoldingsCard';
import BreachCard from '../../components/BreachCard';
import Panel from '../../components/Panel';
import { OwnershipLine } from '../../components/Ownership';
import WebsiteTrackers from '../../components/WebsiteTrackers';

export default function CompanyDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { mode, data, workspace, dispatch, companies, actions, breachChecks } = useWorkspace();
  const [evidence, setEvidence] = useState<Evidence | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const company = companies.find((c) => c.id === id && workspace.companyIds.includes(c.id));
  if (!company)
    return (
      <View style={styles.stack}>
        <Empty level={1} title="Company not in this workspace">
          Choose a company from your current workspace. Sample and personal company details are kept
          separate.
        </Empty>
        <Button label="Go to companies" onPress={() => router.replace('/map?view=list')} />
      </View>
    );
  const relationshipSource =
    mode === 'demo'
      ? data.evidence.find((e) => e.id === `${company.id}-relationship`)!
      : addedEvidence(company);
  const facts = data.facts.filter((f) => f.companyId === id);
  const candidate = mode === 'personal' ? workspace.imports?.confirmed[company.id] : undefined;
  const removalBlocked =
    !!candidate && (workspace.imports?.rejectedDomains.length ?? 0) >= MAX_DOMAINS;
  const importSource = candidate ? importedEvidence(company.id, candidate) : null;
  return (
    <View style={styles.stack}>
      <Button
        label="Back to companies"
        variant="quiet"
        onPress={() => router.push('/map?view=list')}
      />
      <View style={styles.row}>
        <Avatar name={company.name} />
        <View style={styles.grow}>
          <Heading level={1}>{company.name}</Heading>
          <Small>
            {company.category} · {company.isDemo ? `${company.parent} · ` : ''}
            {company.domain}
          </Small>
        </View>
      </View>
      {mode === 'personal' && <OwnershipLine company={company} />}
      <Card>
        <Badge demo={company.isDemo}>
          {company.isDemo ? 'Demo — fictional data' : 'Added by you'}
        </Badge>
        <Body>
          {company.isDemo
            ? 'A labeled sample observation includes this company in the fictional workspace.'
            : candidate
              ? candidate.origin?.kind === 'PASSWORD_MANAGER'
                ? 'You confirmed a site from a saved-login file. The credential can be stale or belong to someone else; current ownership and holdings are not verified.'
                : `You confirmed a sender-domain suggestion. A trace in ${candidate.origin ? 'your Gmail read' : 'your file'} does not verify an account or current data holding.`
              : 'You selected this company. No account or personal data holding was verified.'}
        </Body>
        <Button
          label="View relationship evidence"
          variant="quiet"
          onPress={() => setEvidence(relationshipSource)}
        />
      </Card>
      {importSource && (
        <Card>
          <Badge>{observationLabel(importSource)}</Badge>
          <Body>{importSource.claim}</Body>
          <Small>{importSource.limitations}</Small>
          <Button label="View import evidence" onPress={() => setEvidence(importSource)} />
        </Card>
      )}
      {candidate && <HoldingsCard candidate={candidate} />}
      {mode === 'personal' && breachChecks[company.id] && (
        <BreachCard check={breachChecks[company.id]!} />
      )}
      {'reviewed' in company && (
        <Card>
          <Heading>Discovered domain · not reviewed</Heading>
          <Small>
            This domain is separate from our bundled catalog. Its ownership and policies have not
            been reviewed. Choosing a category is your own label.
          </Small>
          <Filters
            label="Your category"
            options={['Unknown', ...CategorySchema.options]}
            value={company.category}
            onChange={(category) =>
              dispatch({ type: 'IMPORT_CATEGORY', mode, companyId: company.id, category })
            }
          />
        </Card>
      )}
      <View testID="policy-section" style={styles.stack}>
        <Heading>What its policy says</Heading>
        <Body muted>
          {company.isDemo
            ? 'The following statements are invented policy examples.'
            : 'Selected general statements, with their conditions. These summaries are not a complete policy review.'}
        </Body>
        {!facts.length && (
          <Card>
            <Badge>Unknown</Badge>
            <Body>
              Policy information not yet reviewed. No privacy facts or external control links have
              been inferred from this domain.
            </Body>
          </Card>
        )}
        {facts.map((fact) => {
          const source = data.evidence.find((e) => e.id === fact.evidenceId)!;
          const policyRelationship =
            fact.recipientCategory &&
            validateRelationship(
              {
                id: `policy-${fact.id}`,
                from: company.id,
                to: fact.recipientCategory,
                kind: 'POLICY_DECLARED',
                evidenceId: source.id,
                isDemo: company.isDemo,
              },
              [source],
              mode,
              facts,
            );
          return (
            <Card key={fact.id}>
              <Small>
                {fact.dataCategory}
                {company.isDemo ? ' · Example' : ''}
              </Small>
              <View style={[styles.row, { justifyContent: 'space-between' }]}>
                <View style={styles.grow}>
                  <Heading level={3}>{fact.question}</Heading>
                </View>
                <Badge>{fact.value}</Badge>
              </View>
              <Body>{fact.explanation}</Body>
              {source.excerpt && <Small>Source excerpt: “{source.excerpt}”</Small>}
              <Small>
                {source.region} · {company.isDemo ? 'Example review' : 'Reviewed'}:{' '}
                {source.reviewedAt ?? 'Unknown'}
              </Small>
              {policyRelationship && (
                <View style={{ gap: 8 }}>
                  <Badge>Policy layer · general company-declared practice</Badge>
                  <Body>
                    {company.name} · · · → {fact.recipientCategory}
                  </Body>
                  <Small>
                    The recipient is a category, not a named company. This is a separate policy
                    relationship; it does not establish a personal transfer.
                  </Small>
                </View>
              )}
              <Button label="View evidence" onPress={() => setEvidence(source)} />
            </Card>
          );
        })}
      </View>
      {mode === 'personal' && <WebsiteTrackers domain={company.domain} />}
      <Card>
        <Heading>What this does not prove</Heading>
        <Body muted>
          A published policy does not establish which data this company has about you, which
          settings apply, or whether it transferred your information. Adding or removing a company
          here changes your list only.
        </Body>
      </Card>
      <Heading>Available actions</Heading>
      {'reviewed' in company && (
        <Body>
          Use the service’s app or a bookmark you already trust to find its privacy settings. We
          have not reviewed a link for this domain.
        </Body>
      )}
      {actions
        .filter((a) => a.companyId === id)
        .map((a) => (
          <TaskCard key={a.id} action={a} />
        ))}
      <Button
        label={sourcesOpen ? 'Hide source details' : 'Expand source details'}
        onPress={() => setSourcesOpen(!sourcesOpen)}
      />
      {sourcesOpen && (
        <Card>
          {facts.map((f) => {
            const e = data.evidence.find((e) => e.id === f.evidenceId)!;
            return (
              <View key={f.id} style={{ gap: 8 }}>
                <Body>{e.sourceTitle}</Body>
                <Small>
                  {e.product} · {e.region}
                  {'\n'}
                  {e.isDemo ? 'Example reviewed date' : 'Reviewed'}: {e.reviewedAt ?? 'Unknown'}
                </Small>
                <Button label={`View evidence for ${f.question}`} onPress={() => setEvidence(e)} />
              </View>
            );
          })}
        </Card>
      )}
      {mode === 'personal' && (
        <Button
          label={`Remove ${company.name} from workspace`}
          variant="danger"
          onPress={() => setConfirm(true)}
        />
      )}
      {confirm && (
        <Panel title="Remove this company?" onClose={() => setConfirm(false)}>
          <Body>
            This stops showing {company.name} and removes its local action progress and attached
            import metadata. It does not delete data held by the company or resolve exposure
            evidence. Imported domains stay hidden on later imports while this removal decision is
            retained. You can make one eligible again from Previously removed domains on the import
            screen.
          </Body>
          {removalBlocked && (
            <Body>
              The import decision limit is full. Reconsider a previously removed domain on the
              import screen to make room for another removal.
            </Body>
          )}
          <Button
            disabled={removalBlocked}
            label="Remove company"
            variant="danger"
            onPress={() => {
              dispatch({ type: 'REMOVE', mode, companyId: company.id });
              router.replace('/map?view=list');
            }}
          />
          <Button label="Keep company" onPress={() => setConfirm(false)} />
        </Panel>
      )}
      {evidence && <EvidencePanel evidence={evidence} onClose={() => setEvidence(null)} />}
    </View>
  );
}
