import React, { useEffect, useState } from 'react';
import ForgeReconciler, {
  Box,
  Button,
  Checkbox,
  CodeBlock,
  Heading,
  Inline,
  Link,
  Lozenge,
  ProgressBar,
  SectionMessage,
  Spinner,
  Stack,
  Tab,
  TabList,
  TabPanel,
  Tabs,
  Tag,
  TagGroup,
  Text,
  TextArea,
  useProductContext,
  xcss,
} from '@forge/react';
import { invoke } from '@forge/bridge';

const cardStyle = xcss({
  backgroundColor: 'color.background.neutral',
  borderColor: 'color.border',
  borderWidth: 'border.width',
  borderStyle: 'solid',
  borderRadius: 'border.radius.200',
  padding: 'space.150',
  flexGrow: 1,
});

const subCardStyle = xcss({
  backgroundColor: 'elevation.surface.sunken',
  borderColor: 'color.border',
  borderWidth: 'border.width',
  borderStyle: 'solid',
  borderRadius: 'border.radius.100',
  padding: 'space.100',
});

function gateAppearance(status) {
  if (status === 'READY TO SHIP') return 'success';
  if (status === 'BLOCKED') return 'removed';
  return 'moved';
}

function progressAppearance(score) {
  if (score >= 85) return 'success';
  if (score >= 60) return 'default';
  return 'inverse';
}

const IssuePanelApp = () => {
  const context = useProductContext();
  const issueKey = context?.extension?.issue?.key;

  const [state, setState] = useState(null);
  const [audit, setAudit] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [evidence, setEvidence] = useState('');
  const [diffText, setDiffText] = useState('');
  const [testsPassed, setTestsPassed] = useState(true);
  const [postComment, setPostComment] = useState(false);
  const [confirmedAcIds, setConfirmedAcIds] = useState([]);
  const [adrOverrideConfirmed, setAdrOverrideConfirmed] = useState(false);

  const loadDashboard = async () => {
    if (!issueKey) return;
    setLoading(true);
    setError(null);
    try {
      const res = await invoke('getIssueDashboard', { issueKey });
      setState(res.state);
      setAudit(res.audit || []);
    } catch (err) {
      setError(err.message || 'Failed to load ShipGate data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (issueKey) {
      loadDashboard();
    }
  }, [issueKey]);

  const toggleAcConfirm = (acId, checked) => {
    setConfirmedAcIds((prev) =>
      checked ? [...new Set([...prev, acId])] : prev.filter((id) => id !== acId)
    );
  };

  const handleRefreshContext = async () => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await invoke('compileContext', { issueKey });
      setState(res.state);
      setAudit(res.audit || []);
      setNotice('Context refreshed from Jira, Confluence & Teamwork Graph.');
    } catch (err) {
      setError(err.message || 'Context compilation failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleAnalyzeDiff = async () => {
    if (!diffText.trim()) {
      setError('Paste a unified git diff or code summary to analyze.');
      return;
    }
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await invoke('analyzeDiff', { issueKey, diffText });
      setState(res.state);
      setAudit(res.audit || []);
      const modeLabel = res.diffAnalysis.isUnifiedDiff ? 'added diff lines' : 'summary text';
      setNotice(
        `Analyzed ${modeLabel} (${res.diffAnalysis.changedFileCount} files, ${res.diffAnalysis.securityFindings.length} security flags).`
      );
    } catch (err) {
      setError(err.message || 'Diff analysis failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleVerify = async () => {
    if (!evidence.trim() && confirmedAcIds.length === 0) {
      setError('Enter verification evidence or confirm at least one Acceptance Criterion.');
      return;
    }
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await invoke('verifyReadiness', {
        issueKey,
        evidenceSummary: evidence || `Confirmed ${confirmedAcIds.join(', ')}`,
        testsPassed,
        confirmedAcIds,
        adrOverrideConfirmed,
        postComment,
      });
      setState(res.state);
      setAudit(res.audit || []);
      setEvidence('');
      const synced = res.state?.jiraSync?.commentPublished
        ? ' Gate Report comment & label synced to Jira.'
        : ' (Preview saved; check "Post Gate Report" when ready to publish to Jira.)';
      setNotice(`Gate updated to ${res.state.gateStatus} (${res.state.confidenceScore}/100).${synced}`);
    } catch (err) {
      setError(err.message || 'Verification failed.');
    } finally {
      setBusy(false);
    }
  };

  if (loading && !state) {
    return (
      <Box padding="space.200">
        <Inline space="space.100" alignBlock="center">
          <Spinner size="medium" />
          <Text>Compiling Teamwork Graph context...</Text>
        </Inline>
      </Box>
    );
  }

  const possibleConflicts =
    state?.adrCompliance?.possibleConflicts || state?.adrCompliance?.flaggedRules || [];

  return (
    <Box padding="space.150">
      <Stack space="space.200">
        <Inline spread="space-between" alignBlock="center">
          <Inline space="space.100" alignBlock="center">
            <Heading as="h3">ShipGate Release Gate</Heading>
            {state && (
              <Lozenge appearance={gateAppearance(state.gateStatus)} isBold>
                {state.gateStatus}
              </Lozenge>
            )}
            {state?.specDriftDetected && (
              <Lozenge appearance="moved" isBold>
                SPEC DRIFT
              </Lozenge>
            )}
          </Inline>
          <Button appearance="subtle" onClick={handleRefreshContext} isDisabled={busy}>
            {busy ? 'Syncing...' : 'Refresh Context'}
          </Button>
        </Inline>

        {error && (
          <SectionMessage appearance="error">
            <Text>{error}</Text>
          </SectionMessage>
        )}

        {notice && (
          <SectionMessage appearance="confirmation">
            <Text>{notice}</Text>
          </SectionMessage>
        )}

        {state?.specDriftDetected && (
          <SectionMessage title="SpecDrift Detected — Re-Verification Required" appearance="warning">
            <Text>
              {state.specDriftReason ||
                'Linked Confluence ADRs or ticket requirements changed since last verification.'}
            </Text>
          </SectionMessage>
        )}

        {state && (
          <>
            <Inline space="space.150" shouldWrap>
              <Box xcss={cardStyle}>
                <Stack space="space.100">
                  <Inline spread="space-between" alignBlock="center">
                    <Text>Context Completeness</Text>
                    <Lozenge appearance={state.contextScore >= 80 ? 'success' : 'moved'} isBold>
                      {state.contextScore}/100
                    </Lozenge>
                  </Inline>
                  <ProgressBar
                    ariaLabel="Context Completeness Score"
                    value={(state.contextScore || 0) / 100}
                    appearance={progressAppearance(state.contextScore || 0)}
                  />
                </Stack>
              </Box>

              <Box xcss={cardStyle}>
                <Stack space="space.100">
                  <Inline spread="space-between" alignBlock="center">
                    <Text>Ship Confidence</Text>
                    <Lozenge appearance={gateAppearance(state.gateStatus)} isBold>
                      {state.confidenceScore}/100
                    </Lozenge>
                  </Inline>
                  <ProgressBar
                    ariaLabel="Ship Confidence Score"
                    value={(state.confidenceScore || 0) / 100}
                    appearance={progressAppearance(state.confidenceScore || 0)}
                  />
                </Stack>
              </Box>
            </Inline>

            <TagGroup>
              <Tag
                text={
                  state.teamworkGraphUsed
                    ? `TWG: ${(state.teamworkGraphQueries || []).join(', ')}`
                    : 'Jira/Confluence Graph'
                }
                color={state.teamworkGraphUsed ? 'blue' : 'standard'}
              />
              <Tag text={`${state.acceptanceCriteria?.length || 0} Acceptance Criteria`} />
              <Tag
                text={`${state.adrConstraints?.length || 0} ADR Guardrails`}
                color={state.adrConstraints?.length > 0 ? 'purple' : 'standard'}
              />
              <Tag
                text={`${state.unresolvedBlockers?.length || 0} Blockers`}
                color={state.unresolvedBlockers?.length > 0 ? 'red' : 'green'}
              />
            </TagGroup>

            {state.warnings?.length > 0 && (
              <SectionMessage title="Context Gaps Detected" appearance="warning">
                <Stack space="space.050">
                  {state.warnings.map((w, idx) => (
                    <Text key={idx}>• {w}</Text>
                  ))}
                </Stack>
              </SectionMessage>
            )}

            <Tabs id="shipgate-issue-tabs">
              <TabList>
                <Tab>Context Graph</Tab>
                <Tab>IDE MCP & Brief</Tab>
                <Tab>Verify / Diff Gate</Tab>
                <Tab>Audit ({audit.length})</Tab>
              </TabList>

              <TabPanel>
                <Box paddingBlockStart="space.150">
                  <Stack space="space.150">
                    <Box xcss={subCardStyle}>
                      <Stack space="space.075">
                        <Heading as="h4">Teamwork Graph Lineage</Heading>
                        <Text>
                          Parent Epic: {state.epic ? `${state.epic.key} — ${state.epic.summary}` : 'None linked'}
                        </Text>
                        <Text>
                          TWG Hierarchy Nodes: {state.teamworkGraphHierarchy?.length || 0} | Linked PRs:{' '}
                          {state.linkedPRs?.length || 0}
                        </Text>
                        <Text>
                          Linked Confluence Specs/ADRs:{' '}
                          {state.linkedDocs?.length > 0
                            ? state.linkedDocs
                                .map((d) => `${d.title}${d.versionNumber ? ` (v${d.versionNumber})` : ''}`)
                                .join(', ')
                            : 'None'}
                        </Text>
                        {state.linkedDocs?.map((doc, idx) =>
                          doc.url ? (
                            <Link key={idx} href={doc.url} openNewTab>
                              Open {doc.title}
                            </Link>
                          ) : null
                        )}
                        {state.unresolvedBlockers?.length > 0 && (
                          <Text>
                            Blocking Issues:{' '}
                            {state.unresolvedBlockers.map((b) => `${b.key} (${b.status})`).join(', ')}
                          </Text>
                        )}
                      </Stack>
                    </Box>

                    {(state.acResults?.length > 0 || state.acceptanceCriteria?.length > 0) && (
                      <Stack space="space.075">
                        <Heading as="h4">Acceptance Criteria Checklist</Heading>
                        {(state.acResults?.length > 0 ? state.acResults : state.acceptanceCriteria).map(
                          (ac) => (
                            <Stack key={ac.id} space="space.025">
                              <Inline space="space.100" alignBlock="center">
                                <Lozenge appearance={ac.verified ? 'success' : 'default'}>
                                  {ac.id}
                                </Lozenge>
                                <Text>{ac.text}</Text>
                              </Inline>
                              {ac.quotedEvidence && (
                                <Text>Evidence: {ac.quotedEvidence}</Text>
                              )}
                            </Stack>
                          )
                        )}
                      </Stack>
                    )}

                    {state.adrConstraints?.length > 0 && (
                      <Stack space="space.075">
                        <Heading as="h4">Extracted ADR Guardrails</Heading>
                        {state.adrConstraints.map((rule) => (
                          <Inline key={rule.id} space="space.100" alignBlock="center">
                            <Lozenge appearance="inprogress">{rule.source}</Lozenge>
                            <Text>{rule.rule}</Text>
                          </Inline>
                        ))}
                      </Stack>
                    )}
                  </Stack>
                </Box>
              </TabPanel>

              <TabPanel>
                <Box paddingBlockStart="space.150">
                  <Stack space="space.150">
                    <Heading as="h4">Copy-Ready IDE MCP Prompt</Heading>
                    <CodeBlock text={state.ideMcpPrompt || ''} language="markdown" />
                    <Heading as="h4">Compiled AI-Ready Build Brief</Heading>
                    <CodeBlock text={state.aiBuildBrief || ''} language="markdown" />
                  </Stack>
                </Box>
              </TabPanel>

              <TabPanel>
                <Box paddingBlockStart="space.150">
                  <Stack space="space.200">
                    <Box xcss={subCardStyle}>
                      <Stack space="space.100">
                        <Heading as="h4">1. Quick Git Diff & ADR Security Check (Added Lines Only)</Heading>
                        <TextArea
                          name="diffText"
                          placeholder="Paste unified git diff — only added (+) lines are scanned so removed anti-patterns pass cleanly..."
                          minimumRows={3}
                          value={diffText}
                          onChange={(e) => setDiffText(e.target.value)}
                        />
                        <Button appearance="default" onClick={handleAnalyzeDiff} isDisabled={busy}>
                          {busy ? 'Analyzing...' : 'Analyze Diff Against ADRs'}
                        </Button>
                        {state.lastDiffAnalysis && (
                          <Stack space="space.050">
                            <Text>
                              Last Diff: {state.lastDiffAnalysis.changedFileCount} file(s) | Test signals:{' '}
                              {state.lastDiffAnalysis.hasTestSignals ? 'Yes' : 'None detected'} | Security flags:{' '}
                              {state.lastDiffAnalysis.securityFindings?.length || 0}
                            </Text>
                            {state.lastDiffAnalysis.securityFindings?.map((f) => (
                              <SectionMessage key={f.id} appearance="warning">
                                <Text>[{f.id}] {f.message}</Text>
                              </SectionMessage>
                            ))}
                          </Stack>
                        )}
                      </Stack>
                    </Box>

                    <Box xcss={subCardStyle}>
                      <Stack space="space.100">
                        <Heading as="h4">2. Verify Ship Readiness & Confirm Gate</Heading>
                        {state.acceptanceCriteria?.length > 0 && (
                          <Stack space="space.050">
                            <Text>Confirm satisfied Acceptance Criteria:</Text>
                            {state.acceptanceCriteria.map((ac) => (
                              <Checkbox
                                key={ac.id}
                                label={`${ac.id}: ${ac.text}`}
                                isChecked={confirmedAcIds.includes(ac.id)}
                                onChange={(e) => toggleAcConfirm(ac.id, e.target.checked)}
                              />
                            ))}
                          </Stack>
                        )}

                        {possibleConflicts.length > 0 && (
                          <SectionMessage title="Possible ADR Conflicts (Human Review)" appearance="warning">
                            <Stack space="space.050">
                              {possibleConflicts.map((c, idx) => (
                                <Text key={idx}>• {c.reason || c.rule}</Text>
                              ))}
                              <Checkbox
                                label="I reviewed these possible ADR conflicts and confirm remediation is complete"
                                isChecked={adrOverrideConfirmed}
                                onChange={(e) => setAdrOverrideConfirmed(e.target.checked)}
                              />
                            </Stack>
                          </SectionMessage>
                        )}

                        <TextArea
                          name="evidence"
                          placeholder="Quote test output or implementation evidence for each criterion..."
                          minimumRows={3}
                          value={evidence}
                          onChange={(e) => setEvidence(e.target.value)}
                        />
                        <Checkbox
                          label="Automated unit/integration tests passed"
                          isChecked={testsPassed}
                          onChange={(e) => setTestsPassed(e.target.checked)}
                        />
                        <Checkbox
                          label="Post Gate Report comment & sync shipgate-* label on Jira issue"
                          isChecked={postComment}
                          onChange={(e) => setPostComment(e.target.checked)}
                        />
                        <Button appearance="primary" onClick={handleVerify} isDisabled={busy}>
                          {busy ? 'Evaluating...' : postComment ? 'Verify & Publish to Jira' : 'Preview & Save Gate Score'}
                        </Button>
                      </Stack>
                    </Box>
                  </Stack>
                </Box>
              </TabPanel>

              <TabPanel>
                <Box paddingBlockStart="space.150">
                  <Stack space="space.100">
                    {audit.length === 0 ? (
                      <Text>No verification events logged yet.</Text>
                    ) : (
                      audit.map((entry, idx) => (
                        <Inline key={idx} space="space.100" alignBlock="center">
                          <Lozenge appearance="inprogress">{entry.source}</Lozenge>
                          <Text>
                            {entry.summary} ({entry.timestamp})
                          </Text>
                        </Inline>
                      ))
                    )}
                  </Stack>
                </Box>
              </TabPanel>
            </Tabs>
          </>
        )}
      </Stack>
    </Box>
  );
};

ForgeReconciler.render(
  <React.StrictMode>
    <IssuePanelApp />
  </React.StrictMode>
);
