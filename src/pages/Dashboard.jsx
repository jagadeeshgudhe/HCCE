import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  FileText,
  ShieldCheck,
  Clock,
  Users,
  ArrowUpRight,
  Activity,
  CheckCircle2,
} from 'lucide-react';
import contractService from '../services/contractService';
import complianceService from '../services/complianceService';
import auditService from '../services/auditService';
import Badge from '../components/Badge';
import { Table, THead, TBody, TR, TH, TD } from '../components/Table';

const statCards = [
  {
    label: 'Total Contracts',
    key: 'totalContracts',
    icon: FileText,
    color: 'text-blue-400',
    bg: 'bg-blue-500/10',
    border: 'border-blue-500/20',
  },
  {
    label: 'Completed Validations',
    key: 'completed',
    icon: ShieldCheck,
    color: 'text-emerald-400',
    bg: 'bg-emerald-500/10',
    border: 'border-emerald-500/20',
  },
  {
    label: 'Pending Reviews',
    key: 'pending',
    icon: Clock,
    color: 'text-amber-400',
    bg: 'bg-amber-500/10',
    border: 'border-amber-500/20',
  },
  {
    label: 'Active Rules',
    key: 'activeRules',
    icon: Activity,
    color: 'text-cyan-400',
    bg: 'bg-cyan-500/10',
    border: 'border-cyan-500/20',
  },
];

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.1 } },
};

const item = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: 'easeOut' } },
};

const mapStatusBadge = (status) => {
  const normalized = (status || '').toString().toLowerCase();
  if (normalized.includes('completed') || normalized.includes('compliant')) return { variant: 'success', label: 'Completed' };
  if (normalized.includes('failed') || normalized.includes('non-compliant')) return { variant: 'danger', label: 'Failed' };
  if (normalized.includes('review') || normalized.includes('pending') || normalized.includes('warning')) return { variant: 'warning', label: 'Review Required' };
  return { variant: 'cyan', label: 'In Progress' };
};

const parseTimestamp = (value) => {
  if (!value) return null;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date : null;
};

const formatTimestamp = (value) => {
  const date = parseTimestamp(value);
  if (date) return date.toLocaleString();
  if (typeof value === 'string' && value.trim().length > 0) return value;
  return 'No timestamp provided';
};

const normalizeContract = (contract) => {
  const uploadedAtRaw = contract.uploaded_at || contract.created_at || contract.uploadedAt || contract.createdAt || contract.createdOn || contract.uploadedAtRaw || contract.upload_date || null;
  const status = contract.status || contract.state || contract.validation_status || contract.status_name || 'Uploaded';
  const owner = contract.uploaded_by_user || contract.uploadedByUser || contract.owner || contract.account || 'System';
  const uploadedBy = contract.uploaded_by_user || contract.uploadedByUser || contract.owner || 'System';
  const complianceRate = Number(contract.compliance_rate || contract.complianceRate || contract.compliance || 0);
  const riskLevel = contract.risk_level || contract.riskLevel || (status.toString().toLowerCase().includes('failed') ? 'High' : 'Medium');

  return {
    id: contract.id || contract.contract_id || contract.file_id || contract.document_id,
    name: contract.filename || contract.name || contract.title || `Contract ${contract.id || contract.contract_id || 'N/A'}`,
    owner,
    uploadedBy,
    status,
    complianceRate: Number.isFinite(complianceRate) ? complianceRate : 0,
    riskLevel,
    findings: Number(contract.findings || contract.findings_count || contract.issue_count || 0),
    uploadedAt: uploadedAtRaw ? formatTimestamp(uploadedAtRaw) : 'Not available',
    uploadedAtRaw,
  };
};

const normalizeFinding = (finding) => {
  const rawStatus = finding.status || finding.state || (typeof finding.satisfied === 'boolean' ? (finding.satisfied ? 'COMPLIANT' : 'NON-COMPLIANT') : '');
  const status = rawStatus.toString();

  return {
    id: finding.id || finding.result_id || finding.rule_id || `${finding.instruction || finding.clause || 'finding'}-${Math.random().toString(36).slice(2, 8)}`,
    status,
    satisfied: finding.satisfied,
    confidence: Number(finding.confidence || finding.score || finding.confidence_score || finding.confidenceScore || 0),
    instruction: finding.instruction || finding.clause || finding.rule || 'Finding',
    details: finding.details || finding.reason || finding.extracted_value || '',
  };
};

const normalizeAuditEvent = (event) => {
  const timestamp = event.timestamp || event.created_at || event.createdAt || event.logged_at || event.recorded_at || 'No timestamp provided';

  return {
    id: event.id || `${event.action || event.type || 'event'}-${timestamp}`,
    action: event.action || event.event || event.type || 'Audit event',
    contract: event.contract || event.file || event.resource || event.target || event.name || 'Audit Event',
    user: event.user || event.actor || event.edited_by || event.modified_by || 'System',
    time: formatTimestamp(timestamp),
    details: event.details || event.reason || event.comment || '',
  };
};

const summarizeFindings = (findings) => {
  const total = findings.length;
  const failed = findings.filter((finding) => {
    const status = (finding.status || '').toString().toLowerCase();
    return status.includes('fail') || status.includes('non-compliant') || finding.satisfied === false;
  }).length;
  const compliant = findings.filter((finding) => {
    const status = (finding.status || '').toString().toLowerCase();
    return status.includes('compl') || finding.satisfied === true;
  }).length;
  const pending = Math.max(0, total - failed - compliant);
  return { total, failed, compliant, pending };
};

export default function Dashboard() {
  const [stats, setStats] = useState({
    totalContracts: 0,
    completed: 0,
    pending: 0,
    activeUsers: 0,
    complianceRate: 0,
    criticalFindings: 0,
    activeRules: 0,
  });
  const [recentActivity, setRecentActivity] = useState([]);
  const [latestContracts, setLatestContracts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const loadDashboardData = async () => {
      setLoading(true);
      setError(null);

      try {
        const [contractsResponse, instructionsResponse] = await Promise.all([
          contractService.listContracts(),
          complianceService.getInstructions(),
        ]);

        const normalizedContracts = Array.isArray(contractsResponse)
          ? contractsResponse.map(normalizeContract)
          : [];

        const sortedContracts = [...normalizedContracts].sort((a, b) => {
          const aDate = parseTimestamp(a.uploadedAtRaw);
          const bDate = parseTimestamp(b.uploadedAtRaw);
          return (bDate?.getTime() || 0) - (aDate?.getTime() || 0);
        });

        const latest = sortedContracts.slice(0, 6);
        const latestContractId = latest[0]?.id;

        const [activeDashboardResponse, auditHistoryResponse] = latestContractId
          ? await Promise.all([
              complianceService.getActiveDashboard(latestContractId),
              auditService.getFileAuditHistory(latestContractId),
            ])
          : [[], []];

        const normalizedFindings = Array.isArray(activeDashboardResponse)
          ? activeDashboardResponse.map(normalizeFinding)
          : [];
        const findingsSummary = summarizeFindings(normalizedFindings);

        const normalizedEvents = Array.isArray(auditHistoryResponse)
          ? auditHistoryResponse.map(normalizeAuditEvent)
          : [];

        const uploadEvents = normalizedContracts
          .filter((contract) => contract.uploadedAtRaw)
          .map((contract) => ({
            id: `upload-${contract.id}`,
            action: 'Contract Uploaded',
            contract: contract.name,
            user: contract.uploadedBy || contract.owner || 'System',
            time: contract.uploadedAt,
            sortTime: parseTimestamp(contract.uploadedAtRaw)?.getTime() || 0,
            details: '',
          }));

        const combinedActivity = [...normalizedEvents, ...uploadEvents]
          .sort((a, b) => b.sortTime - a.sortTime)
          .slice(0, 6);

        const completed = normalizedContracts.filter((contract) => {
          const status = contract.status.toString().toLowerCase();
          return status.includes('completed') || status.includes('compliant') || status.includes('success');
        }).length;

        const pending = normalizedContracts.filter((contract) => {
          const status = contract.status.toString().toLowerCase();
          return !status.includes('completed') && !status.includes('failed') && !status.includes('compliant');
        }).length;

        const activeUsers = new Set(normalizedContracts.map((contract) => contract.owner)).size;
        const totalContracts = normalizedContracts.length;
        const complianceRate = totalContracts > 0 ? Math.round((completed / totalContracts) * 100) : 0;

        setStats({
          totalContracts,
          completed,
          pending,
          activeUsers,
          complianceRate,
          criticalFindings: findingsSummary.failed,
          activeRules: Array.isArray(instructionsResponse) ? instructionsResponse.length : 0,
        });
        setLatestContracts(latest);
        setRecentActivity(combinedActivity);
      } catch (err) {
        console.error('Failed to load dashboard data:', err);
        setError('Unable to load dashboard metrics. Please refresh.');
      } finally {
        setLoading(false);
      }
    };

    loadDashboardData();
  }, []);

  const compliancePercentage = stats.complianceRate || 0;

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-8">
      <motion.div variants={item}>
        <div className="relative overflow-hidden rounded-2xl p-8 bg-white border border-gray-200 shadow-sm">
          <div className="absolute top-0 right-0 w-72 h-72 bg-blue-100/70 rounded-full blur-3xl -z-10" />
          <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
            <div>
              <h1 className="text-3xl lg:text-4xl font-bold text-slate-900 tracking-tight mb-2">Command Center</h1>
              <p className="text-slate-500 flex items-center gap-2">
                <Activity className="w-4 h-4 text-blue-500" /> Enterprise compliance monitoring overview
              </p>
            </div>
            <div className="flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-50 border border-emerald-100">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              <span className="text-sm text-emerald-700">System Healthy</span>
            </div>
          </div>
        </div>
      </motion.div>

      {error && (
        <div className="rounded-xl border border-red-100 bg-red-50 p-5 text-red-700 shadow-sm">{error}</div>
      )}

      {loading ? (
        <div className="rounded-xl border border-gray-200 p-8 text-center text-slate-500 bg-white shadow-sm">Loading dashboard data...</div>
      ) : (
        <motion.div variants={item} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {statCards.map((card, idx) => {
            const Icon = card.icon;
            const value = stats[card.key];
            return (
              <motion.div
                key={card.key}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.1, duration: 0.5 }}
                className="group"
              >
                <div className={`rounded-xl p-6 border border-gray-200 bg-white shadow-sm transition-all`}>
                  <div className="flex items-center justify-between mb-4">
                    <div className={`p-3 rounded-xl ${card.bg}`}>
                      <Icon className={`w-6 h-6 ${card.color}`} />
                    </div>
                    <ArrowUpRight className="w-5 h-5 text-slate-500 transition-all" />
                  </div>
                  <p className="text-3xl font-bold text-slate-900 mb-1">{value}</p>
                  <p className="text-xs text-slate-500 uppercase tracking-wider font-semibold">{card.label}</p>
                  <div className="mt-3 h-1 w-full bg-slate-200 rounded-full overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-cyan-400 to-blue-500 rounded-full" style={{ width: `${Math.min(value * 5, 100)}%` }} />
                  </div>
                </div>
              </motion.div>
            );
          })}
        </motion.div>
      )}

      <motion.div variants={item} className="grid grid-cols-1 xl:grid-cols-[1.5fr_1fr] gap-6">
        <div className="rounded-2xl border border-gray-200 p-6 overflow-hidden bg-white shadow-sm">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Risk Summary</h2>
              <p className="text-sm text-slate-500">Contract exposure by operational category</p>
            </div>
            <Badge variant="cyan">Live</Badge>
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-2">
            <div className="rounded-2xl bg-slate-50 p-4 border border-gray-200">
              <p className="text-xs uppercase tracking-wider text-slate-500 mb-3">Compliance Rate</p>
              <p className="text-4xl font-semibold text-slate-900">{compliancePercentage}%</p>
              <div className="mt-3 h-2 rounded-full bg-slate-200 overflow-hidden">
                <div className="h-full bg-emerald-400" style={{ width: `${compliancePercentage}%` }} />
              </div>
            </div>
            <div className="rounded-2xl bg-slate-50 p-4 border border-gray-200">
              <p className="text-xs uppercase tracking-wider text-slate-500 mb-3">Critical Findings</p>
              <p className="text-4xl font-semibold text-red-600">{stats.criticalFindings}</p>
              <p className="mt-2 text-sm text-slate-500">Issues requiring executive review</p>
            </div>
            <div className="rounded-2xl bg-slate-50 p-4 border border-gray-200">
              <p className="text-xs uppercase tracking-wider text-slate-500 mb-3">Active Compliance Rules</p>
              <p className="text-4xl font-semibold text-slate-900">{stats.activeRules}</p>
              <p className="mt-2 text-sm text-slate-500">Backend rule set from current policy engine</p>
            </div>
            <div className="rounded-2xl bg-slate-50 p-4 border border-gray-200">
              <p className="text-xs uppercase tracking-wider text-slate-500 mb-3">Tracked Owners</p>
              <p className="text-4xl font-semibold text-slate-900">{stats.activeUsers}</p>
              <p className="mt-2 text-sm text-slate-500">Distinct contract owners</p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-gray-200 p-6 overflow-hidden bg-white shadow-sm">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Recent Activity</h2>
              <p className="text-sm text-slate-500">Latest contract and audit events</p>
            </div>
          </div>
          {recentActivity.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-gray-300 p-6 text-center text-slate-500">
              No activity available yet.
            </div>
          ) : (
            <div className="space-y-3">
              {recentActivity.map((item) => (
                <div key={item.id} className="rounded-2xl border border-gray-200 p-4 bg-slate-50">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-sm text-slate-900 font-medium truncate">{item.action}</p>
                      <p className="text-xs text-slate-500 mt-1">{item.contract}</p>
                      {item.details ? <p className="text-xs text-slate-500 mt-1">{item.details}</p> : null}
                    </div>
                    <span className="text-xs text-slate-500">{item.time}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </motion.div>

      <motion.div variants={item} className="rounded-2xl border border-gray-200 p-6 overflow-hidden bg-white shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Latest Audits</h2>
            <p className="text-sm text-slate-500">Recent contract review snapshots from the active workload</p>
          </div>
          <Link to="/contracts" className="text-xs uppercase tracking-[0.18em] text-blue-600 hover:text-blue-700">
            View contracts
          </Link>
        </div>

        <Table>
          <THead>
            <TR>
              <TH>Contract</TH>
              <TH>Status</TH>
              <TH>Compliance</TH>
              <TH>Risk</TH>
              <TH>Owner</TH>
              <TH>Uploaded</TH>
            </TR>
          </THead>
          <TBody>
            {loading ? (
              <TR>
                <TD colSpan={6} className="py-10 text-center text-slate-500">Loading latest contracts…</TD>
              </TR>
            ) : latestContracts.length === 0 ? (
              <TR>
                <TD colSpan={6} className="py-10 text-center text-slate-500">No recent audits available.</TD>
              </TR>
            ) : (
              latestContracts.map((contract) => {
                const badge = mapStatusBadge(contract.status);
                return (
                  <TR key={contract.id}>
                    <TD className="max-w-[220px] truncate">{contract.name}</TD>
                    <TD><Badge variant={badge.variant}>{badge.label}</Badge></TD>
                    <TD>{contract.complianceRate ?? 'N/A'}%</TD>
                    <TD>
                      <Badge variant={contract.riskLevel === 'High' ? 'danger' : contract.riskLevel === 'Low' ? 'success' : 'warning'}>
                        {contract.riskLevel}
                      </Badge>
                    </TD>
                    <TD>{contract.owner}</TD>
                    <TD>{contract.uploadedAt}</TD>
                  </TR>
                );
              })
            )}
          </TBody>
        </Table>
      </motion.div>
    </motion.div>
  );
}
