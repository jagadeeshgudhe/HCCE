import { useEffect, useState, useMemo } from 'react';

import { motion } from 'framer-motion';
import {
  History,
  Search,
  User,
  Clock,
  MessageCircle,
} from 'lucide-react';
import contractService from '../services/contractService';
import auditService from '../services/auditService';

const parseTimestamp = (value) => {
  if (!value) return null;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date : null;
};

const formatTimestamp = (value) => {
  const date = parseTimestamp(value);
  if (date) {
    return new Intl.DateTimeFormat('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }).format(date);
  }
  if (typeof value === 'string' && value.trim().length > 0) return value;
  return 'No timestamp available';
};

const toTitleCase = (value) =>
  value
    .replace(/[-_]+/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, (char) => char.toUpperCase());

const getEventTitle = (rawAction) => {
  const action = (rawAction || '').toString().trim();
  if (!action) return 'Audit Record';
  return toTitleCase(action);
};

const getSummaryText = (entry, action) => {
  const candidate =
    entry.summary ||
    entry.description ||
    entry.instruction ||
    entry.note ||
    entry.details ||
    entry.reason ||
    entry.value ||
    action ||
    'No summary available.';
  return String(candidate).trim() || 'No summary available.';
};

const normalizeField = (value) => {
  if (value === undefined || value === null) return '';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  const trimmed = String(value).trim();
  if (/^(true|yes|y)$/i.test(trimmed)) return 'Yes';
  if (/^(false|no|n)$/i.test(trimmed)) return 'No';
  return trimmed;
};

const isChangeField = (key) => /(_changed|Changed)$/.test(key);

const getRelatedKeys = (base) => {
  const camelBase = base.replace(/_([a-z])/g, (_, char) => char.toUpperCase());
  return {
    previous: [
      `previous_${base}`,
      `old_${base}`,
      `before_${base}`,
      `previous${camelBase}`,
      `old${camelBase}`,
      `before${camelBase}`,
    ],
    current: [
      `new_${base}`,
      `current_${base}`,
      `after_${base}`,
      `updated_${base}`,
      `new${camelBase}`,
      `current${camelBase}`,
      `after${camelBase}`,
      `updated${camelBase}`,
    ],
  };
};

const getChangeValuesFromObject = (value) => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const previous = normalizeField(
    value.previous ?? value.old ?? value.before ?? value.from ?? value.previous_value ?? value.old_value ?? value.before_value
  );
  const current = normalizeField(
    value.current ?? value.new ?? value.after ?? value.to ?? value.updated ?? value.new_value ?? value.current_value ?? value.after_value
  );
  if (previous || current) {
    return { previous, current };
  }
  return null;
};

const getFirstNormalizedValue = (raw, keys) => {
  for (const key of keys) {
    const value = normalizeField(raw[key]);
    if (value) return value;
  }
  return '';
};

const getChangeLabel = (key) => {
  const base = key.replace(/(_changed|Changed)$/i, '');
  const label = toTitleCase(base);
  return `${label} ${base.toLowerCase() === 'confidence' ? 'Change' : 'Changed'}`;
};

const parseNumericValue = (value) => {
  if (typeof value !== 'string' && typeof value !== 'number') return NaN;
  const numeric = String(value).replace(/[,%\s]+/g, '').replace(/[^0-9.-]/g, '');
  return numeric.length ? Number(numeric) : NaN;
};

const buildChangeRows = (raw) => {
  const rows = [];
  const seen = new Set();

  const addRow = (row) => {
    if (!row || !row.field) return;
    const rowKey = `${row.field}:${row.from ?? row.before}:${row.to ?? row.after}`;
    if (seen.has(rowKey)) return;
    seen.add(rowKey);
    rows.push(row);
  };

  const buildRow = (field, previous, current) => {
    const isReason = /reason/i.test(field);
    const row = {
      field,
      from: previous || '-',
      to: current || '-',
      before: previous || '-',
      after: current || '-',
      type: isReason ? 'beforeAfter' : 'arrow',
      variant:
        !previous || !current
          ? 'warning'
          : Number(previous) < Number(current)
          ? 'success'
          : Number(previous) > Number(current)
          ? 'danger'
          : 'warning',
    };
    return row;
  };

  const scanChangeKeys = (source) => {
    Object.keys(source).forEach((key) => {
      if (!isChangeField(key)) return;
      const label = getChangeLabel(key);
      const objectValues = getChangeValuesFromObject(source[key]);
      if (objectValues) {
        addRow(buildRow(label, objectValues.previous, objectValues.current));
        return;
      }

      const base = key.replace(/(_changed|Changed)$/i, '');
      const related = getRelatedKeys(base);
      const previous = getFirstNormalizedValue(source, related.previous);
      const current = getFirstNormalizedValue(source, related.current);
      addRow(buildRow(label, previous, current));
    });
  };

  scanChangeKeys(raw);

  if (Array.isArray(raw.changes)) {
    raw.changes.forEach((change) => {
      if (!change || typeof change !== 'object') return;
      const field = toTitleCase(String(change.field || change.name || change.key || change.type || 'Field'));
      const previous = normalizeField(change.from ?? change.old ?? change.previous ?? change.before);
      const current = normalizeField(change.to ?? change.new ?? change.current ?? change.after);
      if (previous || current) {
        addRow(buildRow(field, previous, current));
      }
    });
  }

  if (raw.change && Array.isArray(raw.change)) {
    raw.change.forEach((change) => {
      if (!change || typeof change !== 'object') return;
      const field = toTitleCase(String(change.field || change.name || change.key || change.type || 'Field'));
      const previous = normalizeField(change.from ?? change.old ?? change.previous ?? change.before);
      const current = normalizeField(change.to ?? change.new ?? change.current ?? change.after);
      if (previous || current) {
        addRow(buildRow(field, previous, current));
      }
    });
  }

  return rows;
};

const dedupeAuditEntries = (entries) => {
  const seen = new Map();
  entries.forEach((entry) => {
    const key = entry.id || `${entry.title}-${entry.timestamp}-${entry.user}`;
    if (!seen.has(key)) {
      seen.set(key, entry);
    }
  });
  return Array.from(seen.values());
};

const normalizeAuditEntry = (entry) => {
  const action = entry.action || entry.event || entry.type || entry.name || entry.instruction || '';
  const title = getEventTitle(action);
  const timestampValue = entry.timestamp || entry.created_at || entry.createdAt || entry.logged_at || entry.edited_at || entry.recorded_at;
  const timestamp = formatTimestamp(timestampValue);
  const timestampMs = parseTimestamp(timestampValue)?.getTime() ?? 0;
  const summaryText = getSummaryText(entry, action);
  const eventNote = normalizeField(entry.edit_comments ?? entry.note ?? entry.review_notes ?? entry.details ?? entry.description);
  const instruction = String(entry.instruction || entry.instructionText || entry.summary || entry.details || entry.description || summaryText).trim();

  return {
    id: String(entry.id || `${title}-${timestamp}-${entry.user || 'system'}`),
    title: title || 'Audit Record',
    user: normalizeField(entry.user || entry.actor || entry.edited_by || entry.modified_by || entry.editor || 'Unknown'),
    timestamp,
    timestampMs,
    instruction,
    note: eventNote,
    changeRows: buildChangeRows(entry),
    raw: entry,
  };
};

export default function AuditHistory() {
  const [contracts, setContracts] = useState([]);
  const [selectedContract, setSelectedContract] = useState('');
  const [history, setHistory] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const load = async () => {
      try {
        const contractsList = await contractService.listContracts();
        setContracts(contractsList);
        if (contractsList.length > 0) {
          const defaultContractId = String(contractsList[0].id ?? '');
          console.log('[AuditHistory] default selected contract id', defaultContractId);
          setSelectedContract(defaultContractId);
        }
      } catch (err) {
        console.error('Failed to load contracts:', err);
        setContracts([]);
        setError('Unable to load contracts for audit history.');
      }
    };
    load();
  }, []);

  async function loadHistory(cId) {
    setLoading(true);
    setError(null);
    console.log('[AuditHistory] selected contract id', cId);
    console.log('[AuditHistory] audit history request URL', `/compliance/file-audit-history?contract_id=${cId}`);
    try {
      const response = await auditService.getFileAuditHistory(cId);
      setHistory(Array.isArray(response) ? response : []);
    } catch (err) {
      console.error('Failed to load audit history:', err);
      setHistory([]);
      setError('Unable to fetch audit history.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!selectedContract) return;

    const load = async () => {
      await loadHistory(selectedContract);
    };

    load();
  }, [selectedContract]);

  const normalizedHistory = useMemo(
    () => history.map((entry) => normalizeAuditEntry(entry)),
    [history]
  );

  const uniqueHistory = useMemo(
    () => dedupeAuditEntries(normalizedHistory),
    [normalizedHistory]
  );

  const filteredHistory = useMemo(() => {
    const query = search.toLowerCase();
    return uniqueHistory
      .slice()
      .sort((a, b) => b.timestampMs - a.timestampMs)
      .filter((entry) => {
        const searchable = `${entry.title} ${entry.user} ${entry.note} ${entry.instruction}`.toLowerCase();
        if (search && !searchable.includes(query)) return false;
        return true;
      });
  }, [uniqueHistory, search]);

  const selectedContractLabel = useMemo(() => {
    const match = contracts.find((c) => String(c.id) === selectedContract);
    return match ? match.filename || match.name || `Contract #${match.id}` : 'No contract selected';
  }, [contracts, selectedContract]);


  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="space-y-6"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-2">
          <p className="text-sm uppercase tracking-[0.24em] text-slate-400">Enterprise Compliance</p>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900">Audit History</h1>
          <p className="max-w-2xl text-sm leading-6 text-slate-500">
            View the audit trail for contract changes and compliance edits in a focused enterprise history viewer.
          </p>
        </div>

        <div className="relative w-full max-w-sm">
          <select
            value={selectedContract}
            onChange={(e) => setSelectedContract(e.target.value)}
            className="w-full appearance-none rounded-xl border border-slate-200 bg-white py-3 pl-4 pr-10 text-sm text-slate-900 shadow-sm transition focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100"
          >
            {contracts.length === 0 && <option value="">No contracts available</option>}
            {contracts.map((contract) => (
              <option key={contract.id} value={contract.id}>
                #{contract.id} — {contract.filename || contract.name || 'Unnamed Contract'}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-1 items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
            <Search className="h-4 w-4 text-slate-500" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search audit records"
              className="w-full bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400"
            />
          </div>
        </div>
        <p className="mt-4 text-sm text-slate-500">Showing {filteredHistory.length} record{filteredHistory.length === 1 ? '' : 's'} for {selectedContractLabel}.</p>
      </div>

      {error && (
        <div className="rounded-3xl border border-red-100 bg-red-50 p-4 text-sm text-red-700 shadow-sm">
          {error}
        </div>
      )}

      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        {loading ? (
          <div className="flex min-h-[260px] items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-200 border-t-slate-700" />
          </div>
        ) : filteredHistory.length === 0 ? (
          <div className="flex min-h-[260px] flex-col items-center justify-center gap-3 text-slate-500">
            <History className="h-10 w-10" />
            <p className="text-sm">No audit records found for the selected contract.</p>
          </div>
        ) : (
          <div className="space-y-6">
            {filteredHistory.map((entry, index) => {
              return (
                <motion.div
                  key={entry.id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.04, duration: 0.32 }}
                  className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow duration-200 hover:shadow-md"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-400">Instruction</p>
                      <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">{entry.instruction || entry.title}</h2>
                    </div>
                    <span className="rounded-full bg-sky-100 px-3 py-1 text-xs font-semibold uppercase tracking-[0.24em] text-sky-700">Modified</span>
                  </div>

                  <div className="mt-4 grid gap-3 text-sm text-slate-500 sm:grid-cols-3">
                    <div className="flex items-center gap-3 rounded-2xl bg-slate-50 px-3 py-3 shadow-sm ring-1 ring-slate-200/70">
                      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-slate-600 shadow-sm ring-1 ring-slate-200/70">
                        <User className="h-5 w-5" />
                      </span>
                      <div>
                        <p className="text-[11px] uppercase tracking-[0.24em] text-slate-400">Edited By</p>
                        <p className="mt-1 font-semibold text-slate-900">{entry.user || 'Unknown'}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 rounded-2xl bg-slate-50 px-3 py-3 shadow-sm ring-1 ring-slate-200/70">
                      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-slate-600 shadow-sm ring-1 ring-slate-200/70">
                        <Clock className="h-5 w-5" />
                      </span>
                      <div>
                        <p className="text-[11px] uppercase tracking-[0.24em] text-slate-400">Edited At</p>
                        <p className="mt-1 font-semibold text-slate-900">{entry.timestamp}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 rounded-2xl bg-slate-50 px-3 py-3 shadow-sm ring-1 ring-slate-200/70">
                      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-slate-600 shadow-sm ring-1 ring-slate-200/70">
                        <MessageCircle className="h-5 w-5" />
                      </span>
                      <div>
                        <p className="text-[11px] uppercase tracking-[0.24em] text-slate-400">Comment</p>
                        <p className="mt-1 font-semibold text-slate-900">{entry.note || 'No comment'}</p>
                      </div>
                    </div>
                  </div>

                  {entry.changeRows.length > 0 && (
                    <div className="mt-5 border-t border-slate-200 pt-5">
                      <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Changes</p>
                      <div className="mt-4 space-y-4 text-sm text-slate-700">
                        {entry.changeRows.map((row, rowIndex) => {
                          const changeColor =
                            row.variant === 'success'
                              ? 'text-emerald-600'
                              : row.variant === 'danger'
                              ? 'text-rose-600'
                              : 'text-slate-700';
                          const isConfidence = /confidence/i.test(row.field);
                          const previousValue = parseNumericValue(row.from);
                          const updatedValue = parseNumericValue(row.to);
                          const diff = Number.isFinite(previousValue) && Number.isFinite(updatedValue)
                            ? Math.round(updatedValue - previousValue)
                            : null;
                          const diffLabel = diff === null ? null : diff === 0
                            ? 'No change'
                            : diff > 0
                            ? `↑ ${Math.abs(diff)} points increased`
                            : `↓ ${Math.abs(diff)} points decreased`;
                          const diffColor = diff > 0 ? 'text-emerald-600' : diff < 0 ? 'text-rose-600' : 'text-slate-500';

                          return (
                            <div key={`${row.field}-${rowIndex}`} className="rounded-3xl border border-slate-200 bg-slate-50/80 p-4 shadow-sm">
                              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                <p className="font-semibold text-slate-900 text-sm sm:text-base">{row.field}</p>
                                {!isConfidence && row.type !== 'beforeAfter' && (
                                  <p className={`text-sm font-semibold ${changeColor}`}>
                                    {row.from} <span className="mx-2">→</span> {row.to}
                                  </p>
                                )}
                              </div>

                              {isConfidence ? (
                                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                                  <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                                    <p className="text-[11px] uppercase tracking-[0.24em] text-slate-400">Previous Value</p>
                                    <p className="mt-2 text-lg font-semibold text-slate-900">{row.from}</p>
                                  </div>
                                  <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                                    <p className="text-[11px] uppercase tracking-[0.24em] text-slate-400">Updated Value</p>
                                    <p className="mt-2 text-lg font-semibold text-slate-900">{row.to}</p>
                                  </div>
                                  {diffLabel && (
                                    <div className="flex items-center justify-center rounded-2xl bg-slate-100 px-4 py-3 text-sm font-semibold text-slate-700 shadow-sm">
                                      <span className={`${diffColor}`}>{diffLabel}</span>
                                    </div>
                                  )}
                                </div>
                              ) : row.type === 'beforeAfter' ? (
                                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                                  <div className="rounded-2xl border-l-4 border-rose-300 bg-rose-50/80 p-4">
                                    <p className="text-[11px] uppercase tracking-[0.24em] text-rose-600">Before</p>
                                    <p className="mt-2 text-sm font-medium text-slate-700">{row.before}</p>
                                  </div>
                                  <div className="rounded-2xl border-l-4 border-emerald-300 bg-emerald-50/80 p-4">
                                    <p className="text-[11px] uppercase tracking-[0.24em] text-emerald-600">After</p>
                                    <p className="mt-2 text-sm font-medium text-slate-700">{row.after}</p>
                                  </div>
                                </div>
                              ) : null}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </motion.div>
  );
}
