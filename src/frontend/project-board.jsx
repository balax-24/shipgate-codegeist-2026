import React, { useEffect, useState } from 'react';
import ForgeReconciler, {
  BarChart,
  Box,
  Button,
  DonutChart,
  DynamicTable,
  Heading,
  Inline,
  Link,
  Lozenge,
  ProgressBar,
  SectionMessage,
  Select,
  Spinner,
  Stack,
  Text,
  Textfield,
  useProductContext,
  xcss,
} from '@forge/react';
import { invoke } from '@forge/bridge';

const kpiCardStyle = xcss({
  backgroundColor: 'color.background.neutral',
  borderColor: 'color.border',
  borderWidth: 'border.width',
  borderStyle: 'solid',
  borderRadius: 'border.radius.200',
  padding: 'space.200',
  flexGrow: 1,
  minWidth: '150px',
});

const chartCardStyle = xcss({
  backgroundColor: 'elevation.surface',
  borderColor: 'color.border',
  borderWidth: 'border.width',
  borderStyle: 'solid',
  borderRadius: 'border.radius.200',
  padding: 'space.200',
  flexGrow: 1,
});

function gateAppearance(status) {
  if (status === 'READY TO SHIP') return 'success';
  if (status === 'BLOCKED') return 'removed';
  if (status === 'NEEDS REVIEW') return 'moved';
  return 'default';
}

const FILTER_OPTIONS = [
  { label: 'All Release Gates', value: 'ALL' },
  { label: 'Ready to Ship', value: 'READY TO SHIP' },
  { label: 'Needs Review', value: 'NEEDS REVIEW' },
  { label: 'Blocked', value: 'BLOCKED' },
  { label: 'SpecDrift Stale', value: 'SPEC_DRIFT' },
  { label: 'Not Scanned', value: 'NOT SCANNED' },
];

const SAMPLE_ISSUES = [
  {
    issueKey: 'SAMPLE-1',
    summary: 'Implement OAuth 2.1 refresh token rotation',
    status: 'In Review',
    contextScore: 100,
    confidenceScore: 100,
    gateStatus: 'READY TO SHIP',
    specDriftDetected: false,
    isSample: true,
  },
  {
    issueKey: 'SAMPLE-2',
    summary: 'Add rate limiting middleware to auth endpoints',
    status: 'To Do',
    contextScore: 25,
    confidenceScore: 0,
    gateStatus: 'NEEDS REVIEW',
    specDriftDetected: false,
    isSample: true,
  },
  {
    issueKey: 'SAMPLE-3',
    summary: 'Expose session audit webhook for security team',
    status: 'To Do',
    contextScore: 60,
    confidenceScore: 0,
    gateStatus: 'BLOCKED',
    specDriftDetected: true,
    isSample: true,
  },
];

const ProjectBoardApp = () => {
  const context = useProductContext();
  const projectKey = context?.extension?.project?.key;

  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [seedingSample, setSeedingSample] = useState(false);
  const [sampleMode, setSampleMode] = useState(false);
  const [scanningKey, setScanningKey] = useState(null);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [gateFilter, setGateFilter] = useState(FILTER_OPTIONS[0]);

  const loadBoard = async () => {
    if (!projectKey) return;
    setLoading(true);
    setError(null);
    setSampleMode(false);
    try {
      const res = await invoke('getProjectBoard', { projectKey });
      setIssues(res.issues || []);
    } catch (err) {
      setError(err.message || 'Failed to load release confidence board.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (projectKey) {
      loadBoard();
    }
  }, [projectKey]);

  const handleScanAll = async () => {
    setScanning(true);
    setError(null);
    setNotice(null);
    setSampleMode(false);
    try {
      const res = await invoke('scanProjectIssues', { projectKey });
      setIssues(res.issues || []);
    } catch (err) {
      setError(err.message || 'Project scan failed.');
    } finally {
      setScanning(false);
    }
  };

  const handleScanRow = async (issueKey) => {
    if (sampleMode) return;
    setScanningKey(issueKey);
    setError(null);
    try {
      await invoke('scanSingleIssue', { issueKey });
      await loadBoard();
    } catch (err) {
      setError(err.message || `Failed to scan ${issueKey}.`);
    } finally {
      setScanningKey(null);
    }
  };

  const handleTrySamplePreview = () => {
    setSampleMode(true);
    setError(null);
    setNotice('Showing interactive sample sprint data. Click "Create Sample Jira Issue" to test a real ticket in this project.');
    setIssues(SAMPLE_ISSUES);
  };

  const handleCreateSampleIssue = async () => {
    setSeedingSample(true);
    setError(null);
    setNotice(null);
    setSampleMode(false);
    try {
      const res = await invoke('createSampleIssue', { projectKey });
      setIssues(res.issues || []);
      setNotice(`Created sample issue ${res.createdKey} with Acceptance Criteria and scanned it!`);
    } catch (err) {
      setError(err.message || 'Could not create sample Jira issue.');
    } finally {
      setSeedingSample(false);
    }
  };

  const readyCount = issues.filter((i) => i.gateStatus === 'READY TO SHIP').length;
  const reviewCount = issues.filter((i) => i.gateStatus === 'NEEDS REVIEW').length;
  const blockedCount = issues.filter((i) => i.gateStatus === 'BLOCKED').length;
  const notScannedCount = issues.filter((i) => i.gateStatus === 'NOT SCANNED').length;
  const driftCount = issues.filter((i) => i.specDriftDetected).length;

  const scannedIssues = issues.filter((i) => i.contextScore !== null);
  const avgContext = scannedIssues.length
    ? Math.round(scannedIssues.reduce((acc, i) => acc + (i.contextScore || 0), 0) / scannedIssues.length)
    : 0;
  const avgConfidence = scannedIssues.length
    ? Math.round(scannedIssues.reduce((acc, i) => acc + (i.confidenceScore || 0), 0) / scannedIssues.length)
    : 0;

  const filteredIssues = issues.filter((item) => {
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      item.issueKey.toLowerCase().includes(q) ||
      (item.summary || '').toLowerCase().includes(q);
    const filterVal = gateFilter?.value || 'ALL';
    const matchesFilter =
      filterVal === 'ALL'
        ? true
        : filterVal === 'SPEC_DRIFT'
          ? item.specDriftDetected
          : item.gateStatus === filterVal;
    return matchesSearch && matchesFilter;
  });

  const donutData = [
    { type: 'Ready to Ship', value: readyCount },
    { type: 'Needs Review', value: reviewCount },
    { type: 'Blocked', value: blockedCount },
    { type: 'Not Scanned', value: notScannedCount },
  ].filter((d) => d.value > 0);

  const barData = issues.slice(0, 8).flatMap((i) => [
    { issue: i.issueKey, metric: 'Context Score', score: i.contextScore ?? 0 },
    { issue: i.issueKey, metric: 'Ship Confidence', score: i.confidenceScore ?? 0 },
  ]);

  const head = {
    cells: [
      { key: 'issueKey', content: 'Issue', isSortable: true },
      { key: 'summary', content: 'Summary', isSortable: true },
      { key: 'status', content: 'Jira Status', isSortable: true },
      { key: 'contextScore', content: 'Context Readiness', isSortable: true },
      { key: 'confidenceScore', content: 'Ship Confidence', isSortable: true },
      { key: 'gateStatus', content: 'Release Gate', isSortable: true },
      { key: 'actions', content: 'Action' },
    ],
  };

  const rows = filteredIssues.map((item) => ({
    key: item.issueKey,
    cells: [
      {
        content: item.isSample ? (
          <Text>{item.issueKey}</Text>
        ) : (
          <Link href={`/browse/${item.issueKey}`} openNewTab>
            {item.issueKey}
          </Link>
        ),
      },
      { content: item.summary },
      { content: <Lozenge>{item.status}</Lozenge> },
      {
        content:
          item.contextScore !== null ? (
            <Stack space="space.050">
              <Text>{item.contextScore}/100</Text>
              <ProgressBar
                ariaLabel={`${item.issueKey} context`}
                value={item.contextScore / 100}
                appearance={item.contextScore >= 80 ? 'success' : 'default'}
              />
            </Stack>
          ) : (
            <Text>—</Text>
          ),
      },
      {
        content:
          item.confidenceScore !== null ? (
            <Stack space="space.050">
              <Text>{item.confidenceScore}/100</Text>
              <ProgressBar
                ariaLabel={`${item.issueKey} confidence`}
                value={item.confidenceScore / 100}
                appearance={item.confidenceScore >= 85 ? 'success' : 'default'}
              />
            </Stack>
          ) : (
            <Text>—</Text>
          ),
      },
      {
        content: (
          <Inline space="space.050" alignBlock="center">
            <Lozenge appearance={gateAppearance(item.gateStatus)} isBold>
              {item.gateStatus}
            </Lozenge>
            {item.specDriftDetected && (
              <Lozenge appearance="moved">DRIFT</Lozenge>
            )}
          </Inline>
        ),
      },
      {
        content: (
          <Button
            appearance="subtle"
            onClick={() => handleScanRow(item.issueKey)}
            isDisabled={sampleMode || scanningKey === item.issueKey || scanning}
          >
            {scanningKey === item.issueKey ? 'Scanning...' : sampleMode ? 'Sample' : 'Scan'}
          </Button>
        ),
      },
    ],
  }));

  return (
    <Box padding="space.300">
      <Stack space="space.300">
        <Inline spread="space-between" alignBlock="center" shouldWrap>
          <Stack space="space.050">
            <Heading as="h2">ShipGate — Sprint Release Confidence ({projectKey || 'Project'})</Heading>
            <Text>
              Build with Context. Ship with Confidence. Powered by Teamwork Graph, Rovo Agent, Skills & MCP.
            </Text>
          </Stack>
          <Inline space="space.100" shouldWrap>
            <Button appearance="subtle" onClick={handleTrySamplePreview} isDisabled={loading || scanning}>
              Try a Sample Preview
            </Button>
            <Button appearance="subtle" onClick={handleCreateSampleIssue} isDisabled={seedingSample || loading}>
              {seedingSample ? 'Creating...' : 'Create Sample Jira Issue'}
            </Button>
            <Button appearance="subtle" onClick={loadBoard} isDisabled={loading || scanning}>
              Refresh
            </Button>
            <Button appearance="primary" onClick={handleScanAll} isDisabled={scanning || loading}>
              {scanning ? 'Scanning Issues...' : 'Run Project Context Scan'}
            </Button>
          </Inline>
        </Inline>

        {error && (
          <SectionMessage appearance="error">
            <Text>{error}</Text>
          </SectionMessage>
        )}

        {notice && (
          <SectionMessage appearance="information">
            <Text>{notice}</Text>
          </SectionMessage>
        )}

        {driftCount > 0 && (
          <SectionMessage title="SpecDrift Alerts Active" appearance="warning">
            <Text>
              {driftCount} issue(s) experienced Jira or Confluence changes after last verification and require re-verification.
            </Text>
          </SectionMessage>
        )}

        <Inline space="space.200" shouldWrap>
          <Box xcss={kpiCardStyle}>
            <Stack space="space.050">
              <Text>Tracked Issues</Text>
              <Heading as="h2">{issues.length}</Heading>
              <Text>{scannedIssues.length} scanned</Text>
            </Stack>
          </Box>
          <Box xcss={kpiCardStyle}>
            <Stack space="space.050">
              <Text>Ready to Ship</Text>
              <Heading as="h2">{readyCount}</Heading>
              <Lozenge appearance="success" isBold>
                {issues.length ? Math.round((readyCount / issues.length) * 100) : 0}% of sprint
              </Lozenge>
            </Stack>
          </Box>
          <Box xcss={kpiCardStyle}>
            <Stack space="space.050">
              <Text>Avg Context Score</Text>
              <Heading as="h2">{avgContext}/100</Heading>
              <ProgressBar ariaLabel="Avg Context" value={avgContext / 100} />
            </Stack>
          </Box>
          <Box xcss={kpiCardStyle}>
            <Stack space="space.050">
              <Text>Avg Ship Confidence</Text>
              <Heading as="h2">{avgConfidence}/100</Heading>
              <ProgressBar
                ariaLabel="Avg Confidence"
                value={avgConfidence / 100}
                appearance={avgConfidence >= 85 ? 'success' : 'default'}
              />
            </Stack>
          </Box>
          <Box xcss={kpiCardStyle}>
            <Stack space="space.050">
              <Text>Blocked / Drift</Text>
              <Heading as="h2">{blockedCount}</Heading>
              <Lozenge appearance={blockedCount > 0 ? 'removed' : 'default'}>
                {driftCount} SpecDrift
              </Lozenge>
            </Stack>
          </Box>
        </Inline>

        {!loading && issues.length > 0 && (
          <Inline space="space.200" shouldWrap>
            {donutData.length > 0 && (
              <Box xcss={chartCardStyle}>
                <DonutChart
                  title="Release Gate Breakdown"
                  subtitle="Current sprint readiness distribution"
                  data={donutData}
                  colorAccessor="type"
                  labelAccessor="type"
                  valueAccessor="value"
                  height={240}
                  showMarkLabels
                />
              </Box>
            )}
            {barData.length > 0 && (
              <Box xcss={chartCardStyle}>
                <BarChart
                  title="Context vs. Ship Confidence (Top Issues)"
                  subtitle="Compare build context completeness against verified confidence"
                  data={barData}
                  xAccessor="issue"
                  yAccessor="score"
                  colorAccessor="metric"
                  height={240}
                />
              </Box>
            )}
          </Inline>
        )}

        <Inline space="space.150" alignBlock="center" shouldWrap>
          <Box>
            <Textfield
              name="search"
              placeholder="Filter by issue key or summary..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </Box>
          <Box>
            <Select
              name="gateFilter"
              options={FILTER_OPTIONS}
              value={gateFilter}
              onChange={(opt) => setGateFilter(opt)}
            />
          </Box>
        </Inline>

        {loading ? (
          <Inline space="space.100" alignBlock="center">
            <Spinner size="medium" />
            <Text>Loading project release readiness...</Text>
          </Inline>
        ) : (
          <DynamicTable
            head={head}
            rows={rows}
            rowsPerPage={15}
            defaultSortKey="issueKey"
            emptyView={
              <Stack space="space.100">
                <Text>No issues found in this project yet.</Text>
                <Button appearance="primary" onClick={handleCreateSampleIssue} isDisabled={seedingSample}>
                  Create Sample Jira Issue
                </Button>
              </Stack>
            }
          />
        )}
      </Stack>
    </Box>
  );
};

ForgeReconciler.render(
  <React.StrictMode>
    <ProjectBoardApp />
  </React.StrictMode>
);
