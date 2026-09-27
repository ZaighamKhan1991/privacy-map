import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { auditSteps } from '../lib/data/self-audits';
import { AuditAnswer, AuditKind, auditAnswerLabels, auditEvidence } from '../lib/domain/self-audit';
import { useWorkspace } from '../lib/workspace-context';
import { Evidence } from '../lib/domain/models';
import EvidencePanel, { openReviewedUrl } from '../components/EvidencePanel';
import { Badge, Body, Button, Card, Heading, Small, styles } from '../components/ui';

export default function SelfAudit() {
  const { kind } = useLocalSearchParams<{ kind?: string }>();
  const initial = Math.max(
    0,
    auditSteps.findIndex((s) => s.kind === kind),
  );
  const [step, setStep] = useState(initial);
  const [answer, setAnswer] = useState<AuditAnswer | null>(null);
  const [notice, setNotice] = useState('');
  const [evidence, setEvidence] = useState<Evidence | null>(null);
  const { mode, workspace, dispatch, rememberAudits } = useWorkspace();
  const current = auditSteps[step]!;
  const report = workspace.auditReports?.find((r) => r.kind === current.kind);
  const options: AuditAnswer[] =
    current.kind === 'OAUTH_GRANTS'
      ? ['ZERO', 'ONE_TO_FIVE', 'SIX_TO_TWENTY', 'OVER_TWENTY', 'COULD_NOT_FIND']
      : ['YES', 'NO', 'COULD_NOT_FIND'];
  function go(index: number) {
    setStep(index);
    setAnswer(null);
    setNotice('');
  }
  const answered = workspace.auditReports?.filter((r) => r.answer !== 'COULD_NOT_FIND').length ?? 0;
  return (
    <View style={styles.stack}>
      <Heading level={1}>Guided self-audit</Heading>
      <Body>
        Review three settings in your own accounts, then record only a yes/no answer or count band.
        Privacy Map cannot inspect these pages or verify your answers.
      </Body>
      {mode === 'demo' ? (
        <Body>
          Switch to the personal workspace to record your own answers. Nothing is recorded in the
          fictional demo.
        </Body>
      ) : (
        <>
          <Small>
            {answered} of 3 steps reported by you. These reports never count as app-performed checks
            or contribute to a score.
          </Small>
          <View role="group" aria-label="Self-audit steps" style={styles.row}>
            {auditSteps.map((s, i) => (
              <Button
                key={s.kind}
                label={`${i + 1}. ${s.title}`}
                selected={i === step}
                onPress={() => go(i)}
              />
            ))}
          </View>
          <Card>
            <Heading>
              Step {step + 1}: {current.title}
            </Heading>
            <Body>{current.description}</Body>
            <Body>{current.instructions}</Body>
            {current.url && (
              <Button
                label="Open account settings ↗"
                onPress={() =>
                  void openReviewedUrl(current.url!)
                    .then(() =>
                      setNotice(
                        'Opening requested. Return here after reviewing the setting; no answer or check was recorded.',
                      ),
                    )
                    .catch(() =>
                      setNotice(
                        'The settings page could not be opened. Use your usual account settings and the instructions above.',
                      ),
                    )
                }
              />
            )}
            <Small>
              External page; may require sign-in. Destination reviewed {current.reviewedAt}.{' '}
              {current.limitation}
            </Small>
            <Heading level={3}>{current.question}</Heading>
            <View role="group" aria-label={current.question} style={styles.row}>
              {options.map((a) => (
                <Button
                  key={a}
                  label={auditAnswerLabels[a]}
                  selected={answer === a}
                  onPress={() => setAnswer(a)}
                />
              ))}
            </View>
            <Button
              label="Record my answer"
              variant="primary"
              disabled={!answer}
              onPress={() => {
                if (!answer) return;
                dispatch({
                  type: 'AUDIT_REPORT',
                  report: {
                    kind: current.kind as AuditKind,
                    answer,
                    reportedAt: new Date().toISOString().slice(0, 10),
                  },
                });
                setNotice(
                  'Your answer was recorded as self-reported. The app did not check the account.',
                );
              }}
            />
            <Button
              label="Skip this step"
              onPress={() => {
                if (step < 2) go(step + 1);
                else router.push('/checks');
              }}
            />
            {report && (
              <>
                <Badge>Reported by you · {auditAnswerLabels[report.answer]}</Badge>
                <Small>
                  Reported {report.reportedAt}.{' '}
                  {report.answer === 'COULD_NOT_FIND'
                    ? 'This check stays Not run.'
                    : 'This is not an app-performed check.'}
                </Small>
                <Button
                  label="View self-reported evidence"
                  onPress={() => setEvidence(auditEvidence(report))}
                />
                <Button
                  label="Remove this answer"
                  onPress={() => {
                    dispatch({ type: 'AUDIT_REMOVE', kind: current.kind });
                    setAnswer(null);
                    setNotice('Your report was removed. No provider setting was changed.');
                  }}
                />
              </>
            )}
          </Card>
          <View aria-live="polite" aria-atomic role={notice ? 'status' : undefined}>
            {notice ? <Body>{notice}</Body> : null}
          </View>
          <Small>
            {rememberAudits
              ? 'Structured answers and report dates can be saved under your updated import-saving choice.'
              : 'Answers are session-only. Earlier import-saving consent does not cover self-audit answers.'}
          </Small>
          <Button label="Review saving choices" onPress={() => router.push('/settings')} />
          {step < 2 && <Button label="Next step" onPress={() => go(step + 1)} />}
          <Button label="Back to checks" onPress={() => router.push('/checks')} />
        </>
      )}
      {evidence && <EvidencePanel evidence={evidence} onClose={() => setEvidence(null)} />}
    </View>
  );
}
