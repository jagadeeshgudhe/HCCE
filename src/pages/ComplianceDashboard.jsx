import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { toast } from 'react-hot-toast';
import {
  Search,
  Play,
  Loader2,
  Edit3,
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  ChevronDown,
} from 'lucide-react';
import contractService from '../services/contractService';
import complianceService from '../services/complianceService';
import Badge from '../components/Badge';
import { Table, THead, TBody, TR, TH, TD } from '../components/Table';

const parseTimestamp = (value) => {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
};

const statusConfig = {
  COMPLIANT: { badge: 'success', icon: ShieldCheck, label: 'Compliant' },
  'NON-COMPLIANT': { badge: 'danger', icon: ShieldAlert, label: 'Non-Compliant' },
  WARNING: { badge: 'warning', icon: AlertTriangle, label: 'Warning' },
};

export default function ComplianceDashboard() {
  const { contractId } = useParams();
  const activeContract = contractId || '1';

  const [instructions, setInstructions] = useState([]);
  const [findings, setFindings] = useState([]);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('All');
  const [loading, setLoading] = useState(true);
  const [validating, setValidating] = useState(false);
  const [adHocInstruction, setAdHocInstruction] = useState('');
  const [contracts, setContracts] = useState([]);
  const [selectedContract, setSelectedContract] = useState('');
  const [contractsLoading, setContractsLoading] = useState(true);
  const [contractsError, setContractsError] = useState(null);
  const [instructionsLoading, setInstructionsLoading] = useState(true);
  const [instructionsError, setInstructionsError] = useState(null);
  const [pageError, setPageError] = useState(null);
  const [modifiedRows, setModifiedRows] = useState({});
  const [updateLoading, setUpdateLoading] = useState(false);

  useEffect(() => {
    const initialize = async () => {
      setContractsLoading(true);
      setContractsError(null);
      try {
        const contractsList = await contractService.listContracts();
        setContracts(contractsList);
        setSelectedContract(
          contractsList.length > 0 ? contractsList[0].id.toString() : ''
        );
      } catch (err) {
        console.error('Failed to load contracts:', err);
        setContracts([]);
        setSelectedContract('');
        setContractsError('Unable to load uploaded contracts.');
      } finally {
        setContractsLoading(false);
      }
    };
    initialize();
  }, [activeContract]);

  useEffect(() => {
    loadInstructions();
  }, []);

  useEffect(() => {
    if (!selectedContract) {
      setFindings([]);
      return;
    }
    loadFindings(selectedContract);
  }, [selectedContract]);

  const loadInstructions = async () => {
    setInstructionsLoading(true);
    setInstructionsError(null);
    try {
      const items = await complianceService.getInstructions();
      setInstructions(items);
    } catch (err) {
      console.warn('Failed to load compliance instructions:', err);
      setInstructions([]);
      setInstructionsError('Unable to load compliance rules.');
    } finally {
      setInstructionsLoading(false);
    }
  };

  const loadFindings = async (cId) => {
    setLoading(true);
    setPageError(null);
    if (!cId) {
      setFindings([]);
      setModifiedRows({});
      setLoading(false);
      return;
    }
    try {
      const data = await complianceService.getActiveDashboard(cId);
      console.log('[ComplianceDashboard] findings state before set:', findings);
      console.log('[ComplianceDashboard] modifiedRows state before set:', modifiedRows);
      console.log('[ComplianceDashboard] loaded findings count:', Array.isArray(data) ? data.length : 0);
      setFindings(data || []);
      console.log('[ComplianceDashboard] findings state after set:', data || []);
      setModifiedRows({});
    } catch (err) {
      console.error('Failed to load findings:', err);
      setFindings([]);
      setModifiedRows({});
      setPageError('Unable to retrieve compliance findings.');
    } finally {
      setLoading(false);
    }
  };

  const resolveStatus = (item) => {
    if (item.status) return item.status.toString().toUpperCase();
    if (typeof item.satisfied === 'boolean') return item.satisfied ? 'COMPLIANT' : 'NON-COMPLIANT';
    if (typeof item.satisfied === 'string') return item.satisfied.toUpperCase() === 'YES' ? 'COMPLIANT' : 'NON-COMPLIANT';
    return 'WARNING';
  };

  const statusToBoolean = (status) => status === 'COMPLIANT';

  const normalizeField = (item, field) => {
    switch (field) {
      case 'satisfied':
        if (typeof item.satisfied === 'boolean') return item.satisfied;
        if (typeof item.satisfied === 'string') return item.satisfied.toUpperCase() === 'YES';
        return false;
      case 'confidence':
        return Number(item.confidence) || 0;
      case 'reason':
        return item.reason ?? item.details ?? item.extracted_value ?? '';
      case 'extracted_value':
        return item.extracted_value ?? '';
      case 'pagenum':
        return Number(item.pagenum ?? item.page_num ?? item.page) || 0;
      case 'edit_comments':
        return item.edit_comments ?? '';
      default:
        return item[field] ?? '';
    }
  };

  const getFieldValue = (finding, field) => {
    const resultId = String(finding.result_id ?? finding.id ?? finding.resultId ?? '');
    const rowChanges = modifiedRows[resultId];
    if (rowChanges && Object.prototype.hasOwnProperty.call(rowChanges, field)) {
      return rowChanges[field];
    }
    return normalizeField(finding, field);
  };

  const handleFieldChange = (resultId, field, rawValue) => {
    setModifiedRows((prev) => {
      const original = findings.find(
        (item) => String(item.result_id ?? item.id ?? item.resultId ?? '') === String(resultId)
      );
      if (!original) return prev;

      let value = rawValue;
      if (field === 'satisfied') {
        value = rawValue === 'YES';
      }
      if (field === 'confidence' || field === 'pagenum') {
        value = rawValue === '' ? '' : Number(rawValue);
      }

      const originalValue = normalizeField(original, field);
      const changes = { ...(prev[resultId] || {}), [field]: value };
      const cleaned = {};

      Object.entries(changes).forEach(([key, candidate]) => {
        const originalFieldValue = normalizeField(original, key);
        if (key === 'satisfied') {
          if (candidate === originalFieldValue) return;
        } else if (typeof originalFieldValue === 'number') {
          if (candidate === '' && originalFieldValue === 0) return;
          if (Number(candidate) === originalFieldValue) return;
        } else if (candidate === originalFieldValue) {
          return;
        }
        cleaned[key] = candidate;
      });

      if (Object.keys(cleaned).length === 0) {
        const next = { ...prev };
        delete next[resultId];
        return next;
      }

      return { ...prev, [resultId]: cleaned };
    });
  };

  const hasModifiedRows = Object.keys(modifiedRows).length > 0;

  const updateModifiedRows = async () => {
    if (!hasModifiedRows || !selectedContract) return;
    setUpdateLoading(true);
    setPageError(null);

    try {
      await Promise.all(
        Object.entries(modifiedRows).map(([result_id, changes]) =>
          complianceService.editResult({ result_id, ...changes })
        )
      );

      toast.success('Modified findings updated successfully');
      await loadFindings(selectedContract);
    } catch (err) {
      console.error('Update failed:', err);
      toast.error('Unable to update modified findings.');
    } finally {
      setUpdateLoading(false);
    }
  };

  const runValidation = async () => {
    setValidating(true);
    const instructionsToSend = adHocInstruction.trim() ? [adHocInstruction.trim()] : [];

    try {
      await complianceService.runValidation(
        selectedContract,
        [],
        instructionsToSend,
        false
      );
      toast.success('AI Audit pipeline completed');
      setAdHocInstruction('');
      await loadFindings(selectedContract);
    } catch (err) {
      console.error('Validation error:', err);
      toast.error(
        'Validation failed: ' +
          (err?.response?.data?.detail || err?.message || 'Unknown error')
      );
    } finally {
      setValidating(false);
    }
  };

  const filtered = findings.filter((f) => {
    const text = (f.instruction || f.clause || f.reason || f.details || '').toString().toLowerCase();
    const matchSearch = text.includes(search.toLowerCase());
    const status = resolveStatus(f);
    const matchStatus = filterStatus === 'All' || status === filterStatus;
    return matchSearch && matchStatus;
  });

  const confidenceColor = (c) => {
    const value = Number(c) || 0;
    if (value >= 90) return 'text-green-400';
    if (value >= 70) return 'text-amber-400';
    return 'text-red-400';
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="space-y-6"
    >
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Compliance Dashboard</h1>
          <p className="text-sm text-slate-500 mt-1">AI-powered contract compliance findings</p>
        </div>
        <div className="flex items-center gap-3">
          {/* Contract selector */}
          <div className="relative">
            <select
              value={selectedContract}
              onChange={(e) => setSelectedContract(e.target.value)}
              disabled={contractsLoading || contracts.length === 0}
              className="bg-white border border-gray-200 appearance-none pl-4 pr-8 py-2 rounded-lg text-sm text-slate-900 focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed"
            >
              {contractsLoading ? (
                <option value="">Loading uploaded contracts...</option>
              ) : contracts.length > 0 ? (
                contracts.map((c) => (
                  <option key={c.id} value={c.id} className="bg-white">
                    #{c.id} — {(c.filename || c.name || 'Unknown').substring(0, 30)}
                  </option>
                ))
              ) : (
                <option value="">No uploaded contracts available</option>
              )}
            </select>
            <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
          </div>
        </div>
      </div>

      {pageError && (
        <div className="rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-700 shadow-sm">
          {pageError}
        </div>
      )}

      {/* Validation engine */}
      <div className="rounded-xl p-5 border border-gray-200 bg-white shadow-sm space-y-3">
        <h2 className="text-sm font-semibold text-slate-700 uppercase tracking-wider">
          AI Validation Engine
        </h2>
        <textarea
          value={adHocInstruction}
          onChange={(e) => setAdHocInstruction(e.target.value)}
          placeholder="Optional ad-hoc instruction, e.g. 'Is there an indemnity cap matching company requirements?'"
          rows={2}
          className="w-full bg-white border border-gray-200 px-4 py-2.5 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 transition-all resize-none"
        />
        <button
          onClick={runValidation}
          disabled={validating}
          className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors shadow-lg shadow-blue-600/20 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {validating ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Play className="w-4 h-4" />
          )}
          {validating ? 'Running Audit Pipeline...' : 'Run Audit Pipeline'}
        </button>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_0.9fr]">
        <div className="rounded-xl p-5 border border-gray-200 bg-white shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-700 uppercase tracking-wider">
                Live Instructions
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Backend-driven compliance instructions for audit preparation.
              </p>
            </div>
            <span className="text-xs text-slate-500">{instructions.length} items</span>
          </div>
          {instructionsLoading ? (
            <div className="rounded-2xl border border-dashed border-gray-200 p-6 text-center text-slate-500 bg-slate-50">
              Loading compliance rules...
            </div>
          ) : instructionsError ? (
            <div className="rounded-2xl border border-red-100 bg-red-50 p-6 text-center text-sm text-red-700">
              {instructionsError}
            </div>
          ) : instructions.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-gray-200 p-6 text-center text-slate-500 bg-slate-50">
              No compliance instructions are available for this contract.
            </div>
          ) : (
            <div className="space-y-3">
              {instructions.map((instruction, idx) => (
                <div key={instruction.id || idx} className="rounded-xl border border-gray-200/70 p-4 bg-white shadow-sm">
                  <div className="flex flex-col gap-2">
                    <p className="text-sm text-slate-900 font-medium">
                      {instruction.instruction || instruction.title || `Compliance rule ${idx + 1}`}
                    </p>
                    <p className="text-xs text-slate-500">
                      {instruction.description || instruction.summary || (instruction.is_adhoc ? 'Ad-hoc instruction' : 'Compliance rule')}
                    </p>
                  </div>
                  {instruction.reason && (
                    <p className="text-xs text-slate-500 mt-3">{instruction.reason}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl p-5 border border-gray-200 bg-white shadow-sm">
          <h3 className="text-sm font-semibold text-slate-700 uppercase tracking-wider mb-3">
            Contract Selection
          </h3>
          <p className="text-xs text-slate-500">
            Choose the contract to inspect, then run the validation pipeline for live results.
          </p>
        </div>
      </div>

      {/* Search & Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search clauses..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-white border border-gray-200 pl-10 pr-4 py-2 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 transition-all"
          />
        </div>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="w-full bg-white border border-gray-200 px-4 py-2 rounded-lg text-sm text-slate-900 focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 cursor-pointer"
        >
          <option value="All" className="bg-white">All Statuses</option>
          <option value="COMPLIANT" className="bg-white">Compliant</option>
          <option value="NON-COMPLIANT" className="bg-white">Non-Compliant</option>
          <option value="WARNING" className="bg-white">Warning</option>
        </select>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="text-sm text-slate-500">
          {hasModifiedRows ? `${Object.keys(modifiedRows).length} modified row(s)` : 'No changes yet'}
        </div>
        <button
          onClick={updateModifiedRows}
          disabled={!hasModifiedRows || updateLoading}
          className={`inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            hasModifiedRows
              ? 'bg-blue-600 text-white hover:bg-blue-700 shadow-lg shadow-blue-600/20'
              : 'bg-slate-100 text-slate-500 cursor-not-allowed'
          }`}
        >
          {updateLoading ? 'Updating…' : 'Update modified rows'}
        </button>
      </div>

      {/* Findings table */}
      <div className="rounded-xl border border-gray-200 overflow-hidden bg-white shadow-sm">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-6 h-6 text-blue-500 animate-spin" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table className="min-w-[1800px]">
              <THead>
                <TR>
                  <TH>result_id</TH>
                  <TH>instruction</TH>
                  <TH>satisfied</TH>
                  <TH>confidence</TH>
                  <TH>reason</TH>
                  <TH>extracted_value</TH>
                  <TH>pagenum</TH>
                  <TH>is_adhoc</TH>
                  <TH>updated_at</TH>
                  <TH>last_edited_by</TH>
                  <TH>last_edited_timestamp</TH>
                  <TH>edit_comments</TH>
                </TR>
              </THead>
              <TBody>
                {filtered.length === 0 ? (
                  <TR>
                    <TD colSpan={12}>
                      <div className="flex flex-col items-center py-10 text-slate-500">
                        <ShieldCheck className="w-8 h-8 mb-2" />
                        <p className="text-sm">No findings yet — run the audit pipeline.</p>
                      </div>
                    </TD>
                  </TR>
                ) : (
                  filtered.map((finding) => {
                    const resultId = String(finding.result_id ?? finding.id ?? finding.resultId ?? '');
                    const instructionText = finding.instruction ?? finding.clause ?? finding.rule ?? 'Untitled Clause';
                    const satisfiedValue = getFieldValue(finding, 'satisfied');
                    const confidenceValue = getFieldValue(finding, 'confidence');
                    const reasonValue = getFieldValue(finding, 'reason');
                    const extractedValue = getFieldValue(finding, 'extracted_value');
                    const pagenumValue = getFieldValue(finding, 'pagenum');
                    const editCommentsValue = getFieldValue(finding, 'edit_comments');
                    const isAdhocValue = finding.is_adhoc ?? finding.isAdhoc ?? finding.adhoc ?? false;
                    const updatedAtValue = parseTimestamp(finding.updated_at ?? finding.updatedAt ?? finding.edited_at ?? finding.modified_at ?? '');
                    const lastEditedByValue = finding.last_edited_by ?? finding.lastEditedBy ?? finding.edited_by ?? finding.modified_by ?? '—';
                    const lastEditedTimestampValue = parseTimestamp(
                      finding.last_edited_timestamp ?? finding.lastEditedTimestamp ?? finding.edited_at ?? finding.modified_at ?? ''
                    );
                    const statusLabel = satisfiedValue ? 'COMPLIANT' : 'NON-COMPLIANT';
                    const cfg = statusConfig[statusLabel] || statusConfig.WARNING;
                    const Icon = cfg.icon;

                    return (
                      <TR key={resultId} className="hover:bg-slate-50 transition-colors align-top">
                        <TD className="whitespace-nowrap text-xs font-mono text-slate-700">{resultId}</TD>
                        <TD className="max-w-[260px] min-w-[220px]">
                          <div className="text-sm text-slate-900 truncate">{instructionText}</div>
                        </TD>
                        <TD>
                          <select
                            value={satisfiedValue ? 'YES' : 'NO'}
                            onChange={(e) => handleFieldChange(resultId, 'satisfied', e.target.value)}
                            className="w-full bg-white border border-gray-200 px-3 py-2 rounded-lg text-sm text-slate-900 focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 cursor-pointer"
                          >
                            <option value="YES">YES</option>
                            <option value="NO">NO</option>
                          </select>
                        </TD>
                        <TD>
                          <input
                            type="number"
                            value={confidenceValue}
                            onChange={(e) => handleFieldChange(resultId, 'confidence', e.target.value)}
                            className="w-full bg-white border border-gray-200 px-3 py-2 rounded-lg text-sm text-slate-900 focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                          />
                        </TD>
                        <TD className="min-w-[260px]">
                          <textarea
                            value={reasonValue}
                            onChange={(e) => handleFieldChange(resultId, 'reason', e.target.value)}
                            rows={2}
                            className="w-full bg-white border border-gray-200 px-3 py-2 rounded-lg text-sm text-slate-900 placeholder:text-slate-500 focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 resize-none"
                          />
                        </TD>
                        <TD className="min-w-[260px]">
                          <textarea
                            value={extractedValue}
                            onChange={(e) => handleFieldChange(resultId, 'extracted_value', e.target.value)}
                            rows={2}
                            className="w-full bg-white border border-gray-200 px-3 py-2 rounded-lg text-sm text-slate-900 placeholder:text-slate-500 focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 resize-none"
                          />
                        </TD>
                        <TD>
                          <input
                            type="number"
                            value={pagenumValue}
                            onChange={(e) => handleFieldChange(resultId, 'pagenum', e.target.value)}
                            className="w-full bg-white border border-gray-200 px-3 py-2 rounded-lg text-sm text-slate-900 focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                          />
                        </TD>
                        <TD className="whitespace-nowrap text-sm text-slate-600">{isAdhocValue ? 'YES' : 'NO'}</TD>
                        <TD className="whitespace-nowrap text-sm text-slate-600">{updatedAtValue}</TD>
                        <TD className="whitespace-nowrap text-sm text-slate-600">{lastEditedByValue}</TD>
                        <TD className="whitespace-nowrap text-sm text-slate-600">{lastEditedTimestampValue}</TD>
                        <TD className="min-w-[220px]">
                          <input
                            type="text"
                            value={editCommentsValue}
                            onChange={(e) => handleFieldChange(resultId, 'edit_comments', e.target.value)}
                            className="w-full bg-white border border-gray-200 px-3 py-2 rounded-lg text-sm text-slate-900 focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                          />
                        </TD>
                      </TR>
                    );
                  })
                )}
              </TBody>
            </Table>
          </div>
        )}
      </div>
    </motion.div>
  );
}
