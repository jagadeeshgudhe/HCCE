import { useState, useMemo, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Search,
  ChevronLeft,
  ChevronRight,
  Upload,
  FileText,
  Zap,
  Filter,
  X,
  ArrowUpRight,
} from 'lucide-react';
import contractService from '../services/contractService';
import Badge from '../components/Badge';
import { Table, THead, TBody, TR, TH, TD } from '../components/Table';

const statusVariantMap = {
  Completed: 'success',
  Validating: 'blue',
  Uploaded: 'cyan',
  Failed: 'danger',
};

const sortDirections = {
  asc: 1,
  desc: -1,
};

const getStatusVariant = (status) => statusVariantMap[status] || 'default';

const normalizeContract = (contract) => {
  const uploadedAtRaw = contract.uploaded_at || contract.created_at || contract.uploadedAt || contract.createdAt || contract.upload_date || null;
  const isActive = contract.is_active === 1 || contract.is_active === true;

  return {
    id: contract.id ?? contract.contract_id ?? contract.file_id ?? contract.document_id,
    filename: contract.filename ?? contract.name ?? contract.title ?? '',
    status: contract.status ?? contract.state ?? '',
    isActive,
    activeStatus: isActive ? 'Active' : 'Inactive',
    uploadedBy: contract.uploaded_by_user ?? contract.uploadedByUser ?? contract.owner ?? '',
    uploadedAt: uploadedAtRaw ? new Date(uploadedAtRaw).toLocaleString() : '',
    uploadedAtRaw,
    gcsKey: contract.gcs_key ?? contract.gcsKey ?? contract.storage_key ?? contract.storageKey ?? '',
  };
};

export default function Contracts() {
  const navigate = useNavigate();
  const [contracts, setContracts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('All');
  const [page, setPage] = useState(1);
  const [sortKey, setSortKey] = useState('filename');
  const [sortDirection, setSortDirection] = useState('asc');
  const perPage = 10;

  useEffect(() => {
    const loadContracts = async () => {
      setLoading(true);
      setError(null);

      try {
        const contractsList = await contractService.listContracts();
        const mappedContracts = Array.isArray(contractsList)
          ? contractsList.map(normalizeContract)
          : [];
        setContracts(mappedContracts);
      } catch (err) {
        console.error('Failed to load contracts:', err);
        setError('Failed to load contracts. Please try again.');
        setContracts([]);
      } finally {
        setLoading(false);
      }
    };

    loadContracts();
  }, []);

  const filteredContracts = useMemo(() => {
    const query = search.toLowerCase();
    return contracts.filter((contract) => {
      const matchesSearch =
        String(contract.id || '')
          .toLowerCase()
          .includes(query) ||
        String(contract.filename || '')
          .toLowerCase()
          .includes(query) ||
        String(contract.status || '')
          .toLowerCase()
          .includes(query) ||
        String(contract.uploadedBy || '')
          .toLowerCase()
          .includes(query) ||
        String(contract.activeStatus || '')
          .toLowerCase()
          .includes(query);

      const matchesStatus = filterStatus === 'All' || contract.status === filterStatus;
      return matchesSearch && matchesStatus;
    });
  }, [contracts, search, filterStatus]);

  const sortedContracts = useMemo(() => {
    return [...filteredContracts].sort((a, b) => {
      const direction = sortDirections[sortDirection] || 1;
      if (sortKey === 'uploadedAtRaw') {
        return direction * ((new Date(b.uploadedAtRaw).getTime() || 0) - (new Date(a.uploadedAtRaw).getTime() || 0));
      }
      return direction * String(a[sortKey] ?? '').localeCompare(String(b[sortKey] ?? ''));
    });
  }, [filteredContracts, sortKey, sortDirection]);

  const totalPages = Math.max(1, Math.ceil(sortedContracts.length / perPage));
  const paginatedContracts = sortedContracts.slice((page - 1) * perPage, page * perPage);

  const handleSort = (key) => {
    if (sortKey === key) {
      setSortDirection((current) => (current === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDirection('asc');
    }
  };

  const renderSortIcon = (key) => {
    if (sortKey !== key) return null;
    return (
      <ArrowUpRight className={`w-3 h-3 transition-transform ${sortDirection === 'desc' ? 'rotate-180' : ''}`} />
    );
  };

  if (loading) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center text-slate-400">
        <div className="flex flex-col items-center gap-3">
          <div className="w-12 h-12 rounded-full border-4 border-blue-200/70 border-t-blue-500 animate-spin" />
          <p className="text-sm">Loading contract registry…</p>
        </div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="space-y-8"
    >
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight mb-2">Contracts Registry</h1>
          <p className="text-slate-500 flex items-center gap-2">
            <FileText className="w-4 h-4 text-blue-500" />
            Manage {filteredContracts.length} legal documents
          </p>
        </div>
        <Link
          to="/contracts/upload"
          className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-medium rounded-lg transition-all shadow-lg shadow-blue-600/30"
        >
          <Upload className="w-4 h-4" />
          Upload Contract
          <Zap className="w-4 h-4" />
        </Link>
      </div>

      {error && (
        <div className="rounded-lg border border-red-100 bg-red-50 p-4 text-red-700 text-sm shadow-sm">
          {error}
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by ID, filename, status, or uploaded by..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-white border border-gray-200 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-all"
          />
        </div>

        <div className="flex gap-2">
          <div className="relative">
            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <select
              value={filterStatus}
              onChange={(e) => {
                setFilterStatus(e.target.value);
                setPage(1);
              }}
              className="pl-10 pr-4 py-2.5 rounded-lg bg-white border border-gray-200 text-slate-900 focus:outline-none cursor-pointer transition-all"
            >
              <option value="All">All Status</option>
              <option value="Uploaded">Uploaded</option>
              <option value="Validating">Validating</option>
              <option value="Completed">Completed</option>
              <option value="Failed">Failed</option>
            </select>
          </div>

          {(search || filterStatus !== 'All') && (
            <button
              onClick={() => {
                setSearch('');
                setFilterStatus('All');
                setPage(1);
              }}
              className="px-3 py-2.5 rounded-lg bg-white border border-gray-200 text-slate-500 hover:text-slate-900 hover:bg-slate-50 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {paginatedContracts.length === 0 ? (
        <div className="rounded-2xl border border-gray-200 bg-white p-12 flex flex-col items-center justify-center text-center shadow-sm">
          <FileText className="w-16 h-16 text-slate-400 mb-4" />
          <h3 className="text-lg font-semibold text-slate-900 mb-1">No contracts found</h3>
          <p className="text-slate-500 mb-6">Adjust filters or upload a new contract to populate the registry.</p>
          <Link
            to="/contracts/upload"
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-50 border border-blue-100 text-blue-700 rounded-lg hover:bg-blue-100 transition-all"
          >
            <Upload className="w-4 h-4" />
            Upload Contract
          </Link>
        </div>
      ) : (
        <div className="overflow-hidden rounded-3xl border border-gray-200 bg-white">
          <Table className="min-w-full">
            <THead>
              <TR>
                <TH onClick={() => handleSort('id')} className="cursor-pointer">
                  <div className="flex items-center gap-2">
                    Contract ID
                    {renderSortIcon('id')}
                  </div>
                </TH>
                <TH onClick={() => handleSort('filename')} className="cursor-pointer">
                  <div className="flex items-center gap-2">
                    Filename
                    {renderSortIcon('filename')}
                  </div>
                </TH>
                <TH onClick={() => handleSort('status')} className="cursor-pointer">
                  <div className="flex items-center gap-2">
                    Status
                    {renderSortIcon('status')}
                  </div>
                </TH>
                <TH onClick={() => handleSort('activeStatus')} className="cursor-pointer">
                  <div className="flex items-center gap-2">
                    Active Status
                    {renderSortIcon('activeStatus')}
                  </div>
                </TH>
                <TH onClick={() => handleSort('uploadedBy')} className="cursor-pointer">
                  <div className="flex items-center gap-2">
                    Uploaded By
                    {renderSortIcon('uploadedBy')}
                  </div>
                </TH>
                <TH onClick={() => handleSort('uploadedAtRaw')} className="cursor-pointer">
                  <div className="flex items-center gap-2">
                    Uploaded Date
                    {renderSortIcon('uploadedAtRaw')}
                  </div>
                </TH>
                <TH>Actions</TH>
              </TR>
            </THead>
            <TBody>
              {paginatedContracts.map((contract) => (
                <TR key={contract.id} className="hover:bg-slate-50 transition-colors">
                  <TD>
                    <div className="text-sm font-semibold text-slate-900">{String(contract.id ?? '')}</div>
                  </TD>
                  <TD>
                    <div className="flex flex-col gap-1">
                      <span className="text-sm font-semibold text-slate-900 truncate">{contract.filename}</span>
                      <span className="text-xs text-slate-500 truncate">{contract.gcsKey}</span>
                    </div>
                  </TD>
                  <TD>
                    <Badge variant={getStatusVariant(contract.status)}>{contract.status || 'Unknown'}</Badge>
                  </TD>
                  <TD>
                    <span className="text-sm font-medium text-slate-700">{contract.activeStatus}</span>
                  </TD>
                  <TD>
                    <span className="text-sm text-slate-700 truncate">{contract.uploadedBy || 'Unknown'}</span>
                  </TD>
                  <TD>
                    <span className="text-sm text-slate-500 truncate">{contract.uploadedAt || 'Not available'}</span>
                  </TD>
                  <TD>
                    <div className="flex flex-col sm:flex-row flex-wrap gap-2">
                      <button
                        onClick={() => navigate(`/contracts/view/${contract.id}`)}
                        className="rounded-lg px-3 py-2 bg-slate-50 text-slate-700 text-xs font-medium hover:bg-slate-100 transition-colors"
                      >
                        View
                      </button>
                      <button
                        onClick={() => navigate(`/compliance/${contract.id}`)}
                        className="rounded-lg px-3 py-2 bg-cyan-50 text-cyan-700 text-xs font-medium hover:bg-cyan-100 transition-colors"
                      >
                        Audit
                      </button>
                      <button
                        onClick={() => navigate(`/contracts/view/${contract.id}`)}
                        className="rounded-lg px-3 py-2 bg-blue-50 text-blue-700 text-xs font-medium hover:bg-blue-100 transition-colors"
                      >
                        Edit
                      </button>
                    </div>
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-between mt-8 pt-6 border-t border-slate-200">
          <span className="text-sm text-gray-500">
            Showing <span className="font-semibold">{(page - 1) * perPage + 1}</span> to{' '}
            <span className="font-semibold">{Math.min(page * perPage, sortedContracts.length)}</span> of{' '}
            <span className="font-semibold">{sortedContracts.length}</span>
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage((prev) => Math.max(1, prev - 1))}
              disabled={page === 1}
              className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 disabled:opacity-30 transition-all"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-1">
              {Array.from({ length: Math.min(5, totalPages) }, (_, index) => {
                const pageNum = page <= 3 ? index + 1 : page - 2 + index;
                if (pageNum > totalPages) return null;
                return (
                  <button
                    key={pageNum}
                    onClick={() => setPage(pageNum)}
                    className={`w-8 h-8 rounded-lg text-xs font-medium transition-all ${
                      page === pageNum
                        ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30'
                        : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
                    }`}
                  >
                    {pageNum}
                  </button>
                );
              })}
            </div>
            <button
              onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}
              disabled={page === totalPages}
              className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 disabled:opacity-30 transition-all"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}
    </motion.div>
  );
}
