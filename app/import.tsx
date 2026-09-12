import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { View, Text } from 'react-native';
import { useWorkspace } from '../lib/workspace-context';
import {
  emptyImport,
  ImportResult,
  ImportCandidate,
  MAX_DOMAINS,
  signalLabels,
  signalStrength,
} from '../lib/import/models';
import { candidateCompanyId, importedEvidence, observationLabel } from '../lib/import/workspace';
import { Evidence } from '../lib/domain/models';
import {
  Badge,
  Body,
  Button,
  Card,
  Heading,
  Small,
  Search,
  Filters,
  styles,
} from '../components/ui';
import HoldingsCard from '../components/HoldingsCard';
import Panel from '../components/Panel';
import EvidencePanel from '../components/EvidencePanel';
import MailImport from '../components/MailImport';
import GmailConnect from '../components/GmailConnect';

export default function ImportScreen() {
  const { mode } = useWorkspace();
  const { source } = useLocalSearchParams<{ source?: string }>();
  return (
    <ImportContent
      key={`${mode}:${source ?? 'file'}`}
      initialSource={source === 'gmail' ? 'gmail' : 'file'}
    />
  );
}
function ImportContent({ initialSource }: { initialSource: 'file' | 'gmail' }) {
  const [source, setSource] = useState(initialSource);
  const { state, mode, dispatch, rememberImports } = useWorkspace();
  const [weak, setWeak] = useState(false);
  const [limit, setLimit] = useState(20);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [evidence, setEvidence] = useState<Evidence | null>(null);
  const [query, setQuery] = useState('');
  const [signalFilter, setSignalFilter] = useState('All signals');
  const [batch, setBatch] = useState<ImportCandidate[] | null>(null);
  const imports = state.personal.imports ?? emptyImport();
  const visible = imports.pending.filter(
    (c) =>
      (weak || c.signal !== 'BULK') &&
      c.domain.includes(query.trim().toLowerCase()) &&
      (signalFilter === 'All signals' ||
        (c.signals ?? [c.signal]).some((s) => signalLabels[s] === signalFilter)),
  );
  const strong = imports.pending.filter((c) => signalStrength(c.signal) === 'Strong');
  const batchFull = !!batch && Object.keys(imports.confirmed).length + batch.length > MAX_DOMAINS;
  const batchChanged =
    !!batch &&
    batch.some((c) => !imports.pending.some((p) => JSON.stringify(p) === JSON.stringify(c)));
  const shown = visible.slice(0, limit);
  const forget = () => {
    dispatch({ type: 'IMPORT_FORGET', mode });
    setNotice('Unconfirmed suggestions and the import summary were forgotten.');
  };
  const receive = (result: ImportResult) => {
    dispatch({ type: 'IMPORT_RESULT', mode, result });
    setLimit(20);
    setNotice(
      `Reading complete. ${result.summary.candidates} sender domains found; already reviewed domains are hidden.`,
    );
  };
  if (mode === 'demo')
    return (
      <View style={styles.stack}>
        <Heading level={1}>Import belongs to your personal workspace</Heading>
        <Body>
          Demo data stays fictional. Switch to personal mode to read your own mail records.
        </Body>
        <Button
          label="Switch to personal import"
          onPress={() => dispatch({ type: 'MODE', mode: 'personal' })}
        />
      </View>
    );
  return (
    <View style={styles.stack}>
      <Heading level={1}>Add companies from your own records</Heading>
      <View style={styles.row}>
        <Button
          label="Use a mail file"
          selected={source === 'file'}
          disabled={busy}
          onPress={() => setSource('file')}
        />
        <Button
          label="Read from Gmail"
          selected={source === 'gmail'}
          disabled={busy}
          onPress={() => setSource('gmail')}
        />
      </View>
      {source === 'gmail' ? (
        <Card>
          <GmailConnect
            onResult={receive}
            onBusy={setBusy}
            onForget={forget}
            rememberImports={rememberImports}
          />
        </Card>
      ) : (
        <>
          <Body>
            Your file is read on this device and never uploaded. No Gmail connection, password, or
            API key is needed.
          </Body>
          <Card>
            <Heading>Start with a mail export</Heading>
            <Body>
              In Google Takeout, deselect all products, select Mail only, and create an export.
              Download and unzip the archive on your device, then choose the .mbox file from its
              Mail folder here.
            </Body>
            <Small>
              Open takeout.google.com yourself to request the export. Takeout can take time to
              prepare it. Keep the downloaded file private—it may contain your full messages.
            </Small>
            <Body muted>
              We inspect sender and subject headers to suggest companies. Subjects are used
              temporarily to classify the reason; message bodies and attachments are skipped. Only
              sender domains, signal classes, counts, and the import date are retained.
            </Body>
            <Small>
              Messages can be spoofed, forwarded, or altered. A matching phrase does not verify an
              account or tell us what data a company holds. English subject patterns and a limited
              domain-suffix list are supported; weak matches and unfamiliar suffixes need extra
              care.
            </Small>
            <Small>
              Common mail-delivery platforms and personal email providers are excluded to avoid
              mistaking a sender’s mail service for your company. Choosing another file replaces
              unconfirmed suggestions. Up to {MAX_DOMAINS} sender domains per file and {MAX_DOMAINS}{' '}
              confirmed import records are supported.
            </Small>
            <MailImport onBusy={setBusy} onForget={forget} onResult={receive} />
          </Card>
        </>
      )}
      <Badge>
        {rememberImports
          ? 'Confirmed import details can be saved on this device'
          : 'Import details are session-only'}
      </Badge>
      <Small>
        The review queue is always session-only. Saving confirmed details and rejection decisions
        requires a separate choice in Settings, even if Remember is already on.
      </Small>
      {Boolean(notice) && (
        <View role="status" aria-live="polite">
          <Body>{notice}</Body>
        </View>
      )}
      {imports.summary && (
        <Card>
          <Heading>What was read</Heading>
          <Body>
            {imports.summary.messages} messages · {imports.summary.candidates} sender domains ·{' '}
            {imports.summary.excluded} excluded senders · {imports.summary.malformed} malformed or
            unsupported messages
          </Body>
          {imports.summary.origin && (
            <Body>
              Gmail ·{' '}
              {imports.summary.origin.mailbox === 'INBOX'
                ? 'Inbox'
                : 'All mail excluding spam and trash'}{' '}
              · up to {imports.summary.origin.limit} messages.
              {imports.summary.limited
                ? ' A message or page limit was reached; more mail may remain unread.'
                : ' This reports only messages returned during this read.'}{' '}
              It does not establish a complete footprint.
            </Body>
          )}
          <Small>
            Imported {imports.summary.importedAt}. {imports.pending.length} awaiting your review.
            Reading again does not automatically add companies or override your decisions.
          </Small>
        </Card>
      )}
      <Heading>Review suggestions</Heading>
      <Small>
        Strong, medium, and weak describe subject-pattern matches—not proof that the sender is
        authentic. Nothing joins your map automatically.
      </Small>
      <Search
        value={query}
        onChange={(q) => {
          setQuery(q);
          setLimit(20);
        }}
        label="Filter sender domains"
      />
      <Filters
        label="Signal pattern"
        options={['All signals', ...Object.values(signalLabels)]}
        value={signalFilter}
        onChange={(value) => {
          setSignalFilter(value);
          setLimit(20);
        }}
      />
      <Button
        label={`Confirm all ${strong.length} strong matches`}
        disabled={busy || !strong.length}
        onPress={() => setBatch([...strong])}
      />
      {(query.trim() || signalFilter !== 'All signals') && (
        <Button
          label={`Confirm ${visible.length} filtered matches`}
          disabled={busy || !visible.length}
          onPress={() => setBatch([...visible])}
        />
      )}
      <Button
        label={weak ? 'Hide weak matches' : 'Show weak matches'}
        selected={weak}
        onPress={() => setWeak(!weak)}
      />
      {['Strong', 'Medium', 'Weak'].map((strength) => {
        const group = shown.filter((c) => signalStrength(c.signal) === strength);
        return group.length ? (
          <View key={strength} style={styles.stack}>
            <Heading level={3}>{strength} matches</Heading>
            {group.map((candidate) => {
              const companyId = candidateCompanyId(candidate);
              const alreadyAdded = state.personal.companyIds.includes(companyId);
              return (
                <Card key={candidate.domain}>
                  <Text style={[styles.h2, { flexShrink: 1 }]}>{candidate.domain}</Text>
                  <Badge>{signalLabels[candidate.signal]}</Badge>
                  <Small>{observationLabel(importedEvidence(companyId, candidate))}</Small>
                  <Body>
                    {candidate.messageCount} message(s) in this{' '}
                    {candidate.origin ? 'Gmail read' : 'export'}.{' '}
                    {alreadyAdded
                      ? 'This company is already on your list. Confirm to attach the import evidence.'
                      : 'Review the sender domain before adding it.'}
                  </Body>
                  <HoldingsCard candidate={candidate} />
                  <View style={styles.row}>
                    <Button
                      label={`Confirm ${candidate.domain}`}
                      variant="primary"
                      disabled={busy || Object.keys(imports.confirmed).length >= MAX_DOMAINS}
                      onPress={() => {
                        dispatch({ type: 'IMPORT_CONFIRM', mode, domain: candidate.domain });
                        setNotice(
                          `${candidate.domain} confirmed by you. Import evidence is attached to its map entry.`,
                        );
                      }}
                    />
                    <Button
                      label={`Reject ${candidate.domain}`}
                      disabled={busy || imports.rejectedDomains.length >= MAX_DOMAINS}
                      onPress={() => {
                        dispatch({ type: 'IMPORT_REJECT', mode, domain: candidate.domain });
                        setNotice(
                          `${candidate.domain} rejected. It will stay hidden on re-import while this decision is retained.`,
                        );
                      }}
                    />
                    <Button
                      label={`Evidence for ${candidate.domain}`}
                      onPress={() => setEvidence(importedEvidence(companyId, candidate))}
                    />
                  </View>
                </Card>
              );
            })}
          </View>
        ) : null;
      })}
      {(Object.keys(imports.confirmed).length >= MAX_DOMAINS ||
        imports.rejectedDomains.length >= MAX_DOMAINS) && (
        <Body>
          Import decision limit reached. Clear app data in Settings before starting a new set.
        </Body>
      )}
      {!shown.length && (
        <Body>
          {imports.pending.length
            ? 'Only weak matches remain. Choose Show weak matches to review them.'
            : 'No suggestions awaiting review. Choose a file or connect Gmail above, or view your confirmed companies.'}
        </Body>
      )}
      {visible.length > limit && (
        <Button label="Show 20 more suggestions" onPress={() => setLimit(limit + 20)} />
      )}
      <Button label="View my map" onPress={() => router.push('/map')} />
      {batch && (
        <Panel title={`Confirm ${batch.length} suggestions?`} onClose={() => setBatch(null)}>
          <Body>
            Review this exact list. New companies will be added to your map; already selected
            companies will receive the mail evidence. Strong means a subject-pattern match, not
            verified identity or holdings.
          </Body>
          {batch.map((candidate) => (
            <Small key={candidate.domain}>
              {candidate.domain} · {signalLabels[candidate.signal]} ·{' '}
              {state.personal.companyIds.includes(candidateCompanyId(candidate))
                ? 'attach evidence'
                : 'add company'}
            </Small>
          ))}
          {batchFull && (
            <Body>
              This batch would exceed the {MAX_DOMAINS}-company import limit. Nothing will be added.
              Close this panel and choose a smaller group.
            </Body>
          )}
          {batchChanged && (
            <Body>
              The review queue changed. Nothing will be added from this list. Close this panel and
              review the current suggestions.
            </Body>
          )}
          <Button
            label={`Confirm these ${batch.length} suggestions`}
            variant="primary"
            disabled={busy || batchFull || batchChanged}
            onPress={() => {
              dispatch({ type: 'IMPORT_CONFIRM_BATCH', mode, candidates: batch });
              setNotice(
                'Batch confirmation requested. Only unchanged, valid suggestions can join your map.',
              );
              setBatch(null);
            }}
          />
          <Button label="Keep reviewing" onPress={() => setBatch(null)} />
        </Panel>
      )}
      {evidence && <EvidencePanel evidence={evidence} onClose={() => setEvidence(null)} />}
    </View>
  );
}
