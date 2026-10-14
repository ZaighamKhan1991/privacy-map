import { useEffect, useState } from 'react';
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
import EvidencePanel from '../components/EvidencePanel';
import MailImport from '../components/MailImport';
import GmailConnect from '../components/GmailConnect';
import {
  ENGLISH_RESULT_CAPTION,
  REVIEW_SORTS,
  sortReview,
} from '../lib/presentation/import-review';
import PasswordImport from '../components/PasswordImport';
import { useNavigationGuard } from '../lib/navigation-context';
import {
  earlierClassifier,
  EARLIER_CLASSIFIER_CAPTION,
  isClassificationRefresh,
} from '../lib/import/inference';
import { mailSummary } from '../lib/presentation/mail-summary';

const EMPTY_IMPORT = emptyImport();
const defaultSelection = (pending: ImportCandidate[]) =>
  new Set(
    pending
      .filter((c) => c.signal !== 'BULK' && c.origin?.kind !== 'PASSWORD_MANAGER')
      .map((c) => c.domain),
  );

export default function ImportScreen() {
  const { mode } = useWorkspace();
  const { source } = useLocalSearchParams<{ source?: string }>();
  return (
    <ImportContent
      key={`${mode}:${source ?? 'file'}`}
      initialSource={source === 'gmail' ? 'gmail' : source === 'passwords' ? 'passwords' : 'file'}
    />
  );
}
function ImportContent({ initialSource }: { initialSource: 'file' | 'gmail' | 'passwords' }) {
  const [source, setSource] = useState(initialSource);
  const [advanced, setAdvanced] = useState(initialSource === 'gmail');
  const [sort, setSort] = useState<string>('Signal strength');
  const { state, mode, dispatch, rememberImports, rememberNewSources } = useWorkspace();
  const { requestNavigation, setImportExit } = useNavigationGuard();
  const [connected, setConnected] = useState(false);
  const [limit, setLimit] = useState(20);
  const [rejectedLimit, setRejectedLimit] = useState(20);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [evidence, setEvidence] = useState<Evidence | null>(null);
  const [query, setQuery] = useState('');
  const [signalFilter, setSignalFilter] = useState('All signals');
  const imports = state.personal.imports ?? EMPTY_IMPORT;
  const [selection, setSelection] = useState(() => ({
    queueVersion: state.importQueueVersion,
    domains: defaultSelection(imports.pending),
  }));
  // A session-only revision distinguishes new reads, including two on the same day.
  // Per-row actions, partial batches and cross-tab pruning preserve explicit unticks.
  if (selection.queueVersion !== state.importQueueVersion) {
    setSelection({
      queueVersion: state.importQueueVersion,
      domains: defaultSelection(imports.pending),
    });
  }
  const reviewMail = mailSummary(imports.pending);
  const selectedDomains = selection.domains;
  const toggleDomains = (domains: string[], select: boolean) => {
    setSelection((previous) => {
      const next = new Set(previous.domains);
      for (const domain of domains) {
        if (select) next.add(domain);
        else next.delete(domain);
      }
      return { ...previous, domains: next };
    });
  };
  const unsaved = imports.importedOnlyIds.some(
    (id) =>
      !rememberImports ||
      (!rememberNewSources && imports.confirmed[id]?.origin?.kind === 'PASSWORD_MANAGER'),
  );
  useEffect(() => {
    setImportExit(
      mode === 'personal'
        ? { pending: imports.pending.length, unsaved, connected }
        : { pending: 0, unsaved: false, connected: false },
    );
    return () => setImportExit({ pending: 0, unsaved: false, connected: false });
  }, [mode, imports.pending.length, unsaved, connected, setImportExit]);
  const visible = sortReview(
    imports.pending.filter(
      (c) =>
        c.domain.includes(query.trim().toLowerCase()) &&
        (signalFilter === 'All signals' ||
          (c.signals ?? [c.signal]).some((s) => signalLabels[s] === signalFilter)),
    ),
    state.importMonthRanges,
    sort,
  );
  const selected = imports.pending.filter((c) => selectedDomains.has(c.domain));
  const allVisibleSelected =
    visible.length > 0 && visible.every((c) => selectedDomains.has(c.domain));
  const otherEmail = imports.pending.filter(
    (c) => c.signal === 'BULK' && !selectedDomains.has(c.domain),
  );
  const batchFull =
    Object.keys(imports.confirmed).length +
      selected.filter((c) => !imports.confirmed[candidateCompanyId(c)]).length >
    MAX_DOMAINS;
  const shown = visible.slice(0, limit);
  const forget = () => {
    dispatch({ type: 'IMPORT_FORGET', mode });
    setNotice('Pending suggestions and the import summary were forgotten.');
  };
  const receive = (result: ImportResult) => {
    setSort('Signal strength');
    dispatch({ type: 'IMPORT_RESULT', mode, result });
    setLimit(20);
    setNotice(
      `Reading complete. ${result.summary.candidates} ${result.summary.origin?.kind === 'PASSWORD_MANAGER' ? 'site' : 'sender'} domains found; already reviewed domains are hidden.`,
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
      <Body>
        Find who has sent you mail, review public policies where available, and ask companies what
        they hold.
      </Body>
      {Object.values(imports.confirmed).some(earlierClassifier) && (
        <Card>
          <Heading>Refresh earlier mail estimates</Heading>
          <Small>{EARLIER_CLASSIFIER_CAPTION}</Small>
          <Body>
            Choose a mail file below. Matching earlier records appear for explicit review;
            confirming refreshes their mail evidence and keeps your companies and task progress.
            Gmail reads still require your separate action.
          </Body>
        </Card>
      )}
      {(imports.pending.length > 0 || unsaved || connected) && (
        <Card testID="import-continuity-note">
          {!!imports.pending.length && (
            <Small>
              {imports.pending.length} suggestions await your review. In-app navigation keeps them;
              reloading or closing the tab loses them.
            </Small>
          )}
          {unsaved && (
            <Small>
              Added imports stay on your map for this session. Save import details in Settings to
              keep them after a reload.
            </Small>
          )}
          {connected && (
            <Small>
              Leaving Gmail clears its connection. Reconnect only to read more; added companies
              remain on your map.
            </Small>
          )}
        </Card>
      )}
      <View style={styles.row}>
        <Button
          label="Use a mail file"
          selected={source === 'file'}
          disabled={busy}
          onPress={() => {
            if (source !== 'file') requestNavigation(() => setSource('file'));
          }}
        />
        <Button
          label="Import saved logins"
          selected={source === 'passwords'}
          disabled={busy}
          onPress={() => {
            if (source !== 'passwords') requestNavigation(() => setSource('passwords'));
          }}
        />
      </View>
      <Button
        label={advanced ? 'Hide advanced' : 'Advanced'}
        selected={advanced}
        onPress={() => {
          if (advanced && source === 'gmail')
            requestNavigation(() => {
              setSource('file');
              setAdvanced(false);
            });
          else setAdvanced(!advanced);
        }}
      />
      {advanced && (
        <Card>
          <Heading level={3}>Advanced Gmail setup</Heading>
          <Small>
            Requires your own Google OAuth client ID. Public Google verification is not available.
          </Small>
          <Button
            label="Read from Gmail"
            selected={source === 'gmail'}
            disabled={busy}
            onPress={() => {
              if (source !== 'gmail') requestNavigation(() => setSource('gmail'));
            }}
          />
        </Card>
      )}
      {source === 'gmail' ? (
        <Card>
          <GmailConnect
            onResult={receive}
            onBusy={setBusy}
            onForget={forget}
            rememberImports={rememberImports}
            onAccessChange={setConnected}
          />
        </Card>
      ) : source === 'passwords' ? (
        <Card>
          <Heading>Find sites in your saved logins</Heading>
          <PasswordImport onResult={receive} onBusy={setBusy} onForget={forget} />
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
            <Small>
              Thunderbird: choose the extensionless mail-folder file from your profile, not its .msf
              index. Apple Mail: choose the mbox file inside the exported .mbox folder. Outlook.com,
              iCloud and Yahoo mail can be synced to a desktop mail client and imported as a local
              MBOX file.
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
              pending suggestions. Up to {MAX_DOMAINS} sender domains per file and {MAX_DOMAINS}{' '}
              added import records are supported.
            </Small>
            <MailImport onBusy={setBusy} onForget={forget} onResult={receive} />
          </Card>
        </>
      )}
      <Badge>
        {rememberImports
          ? 'Added import details can be saved on this device'
          : 'Import details are session-only'}
      </Badge>
      <Small>
        The review queue is always session-only. Saving added import details and rejection decisions
        requires a separate choice in Settings, even if Remember is already on.
      </Small>
      {source === 'passwords' && !rememberNewSources && (
        <Small>
          Saved-login domains are session-only. Earlier mail-saving consent does not include this
          source; review the updated choice in Settings to save it.
        </Small>
      )}
      <View role={notice ? 'status' : undefined} aria-live="polite" aria-atomic>
        {notice ? <Body>{notice}</Body> : null}
      </View>
      {imports.summary && (
        <Card>
          <Heading>What was read</Heading>
          {imports.summary.origin?.kind !== 'PASSWORD_MANAGER' && (
            <Small>{ENGLISH_RESULT_CAPTION}</Small>
          )}
          <Body>
            {imports.summary.messages}{' '}
            {imports.summary.origin?.kind === 'PASSWORD_MANAGER' ? 'saved-login rows' : 'messages'}{' '}
            · {imports.summary.candidates}{' '}
            {imports.summary.origin?.kind === 'PASSWORD_MANAGER'
              ? 'site domains'
              : 'sender domains'}{' '}
            · {imports.summary.excluded} excluded senders · {imports.summary.malformed} malformed or
            unsupported messages
          </Body>
          {imports.summary.origin?.kind === 'GMAIL' && (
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
      {!!imports.rejectedDomains.length && (
        <Card testID="rejected-domains">
          <Heading>Previously removed domains</Heading>
          <Body>
            {imports.rejectedDomains.length}{' '}
            {imports.rejectedDomains.length === 1
              ? 'domain you previously removed or rejected is'
              : 'domains you previously removed or rejected are'}{' '}
            not suggested again.
          </Body>
          <Small>
            Suggest this again makes only that domain eligible for your next import. It does not add
            a company to your map or change other decisions.
          </Small>
          <Small>
            {rememberImports
              ? 'Mail-domain decisions follow your import-saving choice. Saved-login decisions require the separate expanded saving choice.'
              : 'These decisions are session-only. Saving them requires the import-details choice in Settings.'}
          </Small>
          {imports.rejectedDomains.slice(0, rejectedLimit).map((domain) => (
            <View key={domain} style={styles.stack}>
              <Small>
                {domain} ·{' '}
                {rememberImports &&
                (!imports.newSourceRejectedDomains?.includes(domain) || rememberNewSources)
                  ? 'Saved on this device'
                  : 'Session-only'}
              </Small>
              <Button
                label={`Suggest ${domain} again`}
                disabled={busy}
                onPress={() => {
                  dispatch({ type: 'IMPORT_RECONSIDER', mode, domain });
                  setNotice(
                    `${domain} can be suggested again on your next import. Nothing was added to your map.`,
                  );
                }}
              />
            </View>
          ))}
          {imports.rejectedDomains.length > rejectedLimit && (
            <Button
              label="Show 20 more removed domains"
              onPress={() => setRejectedLimit(rejectedLimit + 20)}
            />
          )}
        </Card>
      )}
      {!!reviewMail.senders && (
        <Card>
          <Heading>{reviewMail.senders} sender domains to review</Heading>
          <Body>
            {reviewMail.concentrated}{' '}
            {reviewMail.concentrated === 1 ? 'sender accounts' : 'senders account'} for{' '}
            {reviewMail.percent}% of the messages represented in this mail review queue.
          </Body>
          <Small>
            Transactional or shipping patterns recognised for {reviewMail.transactional} of{' '}
            {reviewMail.senders} senders. Other email still gives you a starting point for a data
            request. These counts exclude already reviewed, unread and excluded senders.
          </Small>
        </Card>
      )}
      <Heading>Review suggestions</Heading>
      <Small>
        Strong, medium, and weak describe matching evidence. A saved login is a strong clue but may
        be stale or belong to someone else. Mail patterns do not authenticate senders. Nothing joins
        your map automatically.
      </Small>
      <Search
        value={query}
        onChange={(q) => {
          setQuery(q);
          setLimit(20);
        }}
        label="Filter site domains"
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
      {Object.keys(state.importMonthRanges).length > 0 && (
        <>
          <Filters
            label="Review order"
            options={[...REVIEW_SORTS]}
            value={sort}
            onChange={(value) => {
              setSort(value);
              setLimit(20);
            }}
          />
          <Small>
            Envelope months describe messages in this file only, not your first or last contact.
            Dates are unverified and stay in this review session.
          </Small>
        </>
      )}
      <Body>
        Strong and medium mail matches are pre-selected. Untick anything that is not yours, then add
        the rest. Other email and saved-login domains start unticked.
      </Body>
      <Small>
        {selected.length} selected across all filters · {visible.length} matching suggestions.
        Selection includes matching rows beyond the current page.
      </Small>
      <Button
        label={`Add these ${selected.length} companies to my map`}
        variant="primary"
        disabled={busy || !selected.length || batchFull}
        onPress={() => {
          if (!selected.length || batchFull) return;
          dispatch({ type: 'IMPORT_CONFIRM_BATCH', mode, candidates: selected });
          setNotice(
            `${selected.length} selected companies submitted to your map. Unticked suggestions stay in the review queue.`,
          );
        }}
      />
      {batchFull && (
        <Body>
          This selection would exceed the {MAX_DOMAINS}-company import limit. Nothing will be added.
          Untick some companies to continue.
        </Body>
      )}
      <Button
        label={allVisibleSelected ? 'Clear selection' : `Select all ${visible.length}`}
        disabled={busy || !visible.length}
        onPress={() =>
          toggleDomains(
            visible.map((c) => c.domain),
            !allVisibleSelected,
          )
        }
      />
      {!!otherEmail.length && (
        <Button
          label={`Select all ${otherEmail.length} other-email domains`}
          disabled={busy}
          onPress={() =>
            toggleDomains(
              otherEmail.map((c) => c.domain),
              true,
            )
          }
        />
      )}
      {(sort === 'Signal strength' ? ['Strong', 'Medium', 'Weak'] : ['Date order']).map(
        (strength) => {
          const group =
            sort === 'Signal strength'
              ? shown.filter((c) => signalStrength(c.signal) === strength)
              : shown;
          return group.length ? (
            <View key={strength} style={styles.stack}>
              {strength === 'Weak' && (
                <Small>
                  Other email — these arrived from an address at this domain, with no subject
                  pattern to say what the relationship is. They are not pre-selected.
                </Small>
              )}
              {group.map((candidate) => {
                const strength = signalStrength(candidate.signal);
                const range = state.importMonthRanges[candidate.domain];
                const companyId = candidateCompanyId(candidate);
                const alreadyAdded = state.personal.companyIds.includes(companyId);
                const refresh = isClassificationRefresh(candidate, imports.confirmed[companyId]);
                return (
                  <Card key={candidate.domain} testID="review-candidate">
                    <Text style={[styles.h2, { flexShrink: 1 }]}>{candidate.domain}</Text>
                    <Badge>
                      {signalLabels[candidate.signal]} · {strength}
                    </Badge>
                    <Button
                      label={`Select ${candidate.domain}`}
                      selected={selectedDomains.has(candidate.domain)}
                      disabled={busy}
                      onPress={() =>
                        toggleDomains([candidate.domain], !selectedDomains.has(candidate.domain))
                      }
                    />
                    {candidate.origin?.kind === 'PASSWORD_MANAGER' && (
                      <Small>
                        From your saved-login file. Not pre-selected — a saved login is stronger
                        evidence than a mail trace and is saved under a separate choice.
                      </Small>
                    )}
                    <Small>{observationLabel(importedEvidence(companyId, candidate))}</Small>
                    <Body>
                      {candidate.messageCount}{' '}
                      {candidate.origin?.kind === 'PASSWORD_MANAGER'
                        ? 'saved-login row(s)'
                        : 'message(s)'}{' '}
                      in this {candidate.origin?.kind === 'GMAIL' ? 'Gmail read' : 'export'}.{' '}
                      {refresh
                        ? 'Review this fresh read. Add to refresh its mail evidence; your selection and task progress stay unchanged.'
                        : alreadyAdded
                          ? 'This company is already on your list. Add to attach the import evidence.'
                          : 'Review the site domain before adding it.'}
                    </Body>
                    {!candidate.origin && (
                      <Small>
                        {range
                          ? `Envelope months in this file: ${range.firstMonth}${range.firstMonth === range.lastMonth ? '' : `–${range.lastMonth}`}`
                          : 'Envelope months unavailable for this review.'}
                      </Small>
                    )}
                    <HoldingsCard candidate={candidate} />
                    <View style={styles.row}>
                      <Button
                        label={`Add ${candidate.domain}`}
                        variant="primary"
                        disabled={
                          busy || (!refresh && Object.keys(imports.confirmed).length >= MAX_DOMAINS)
                        }
                        onPress={() => {
                          dispatch({ type: 'IMPORT_CONFIRM', mode, domain: candidate.domain });
                          setNotice(
                            `${candidate.domain} added by you. Import evidence is attached to its map entry.`,
                          );
                        }}
                      />
                      <Button
                        label={
                          refresh
                            ? `Keep earlier record for ${candidate.domain}`
                            : `Reject ${candidate.domain}`
                        }
                        disabled={
                          busy || (!refresh && imports.rejectedDomains.length >= MAX_DOMAINS)
                        }
                        onPress={() => {
                          dispatch({ type: 'IMPORT_REJECT', mode, domain: candidate.domain });
                          setNotice(
                            refresh
                              ? `${candidate.domain}: earlier record kept. A future read can offer a refresh again.`
                              : `${candidate.domain} rejected. It will stay hidden on re-import while this decision is retained.`,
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
        },
      )}
      {(Object.keys(imports.confirmed).length >= MAX_DOMAINS ||
        imports.rejectedDomains.length >= MAX_DOMAINS) && (
        <Body>
          Import decision limit reached. Reconsider a previously removed domain to free a rejection
          slot, or remove an imported company to free a company slot.
        </Body>
      )}
      {!shown.length && (
        <Body>
          {imports.pending.length
            ? 'No suggestions match these filters. Clear the filters to see the remaining domains.'
            : 'No suggestions awaiting review. Choose a file or connect Gmail above, or view the companies you added.'}
        </Body>
      )}
      {visible.length > limit && (
        <Button label="Show 20 more suggestions" onPress={() => setLimit(limit + 20)} />
      )}
      <Button label="View my map" onPress={() => requestNavigation(() => router.push('/map'))} />
      {evidence && <EvidencePanel evidence={evidence} onClose={() => setEvidence(null)} />}
    </View>
  );
}
