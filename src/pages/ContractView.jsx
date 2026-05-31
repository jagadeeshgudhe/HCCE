import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FileText, ArrowLeft, Loader2, ShieldCheck, AlertTriangle, ExternalLink, ListChecks } from 'lucide-react';
import contractService from '../services/contractService';
import complianceService from '../services/complianceService';
import Badge from '../components/Badge';

export default function ContractView() {
  const { id } = useParams();
  const [pdfUrl, setPdfUrl] = useState(null);
  const [loading, setLoading] = useState(true);
  const [pdfLoading, setPdfLoading] = useState(true);
  const [contract, setContract] = useState(null);
  const [findings, setFindings] = useState([]);
  const [pdfError, setPdfError] = useState(null);
  const [pageError, setPageError] = useState(null);

  const loadContractDetails = async (contractId) => {
    try {
      const viewRes = await contractService.getContractView(contractId);
      const contractDetails = viewRes?.contract || viewRes?.data || viewRes || {};
      setContract({
        id: contractDetails.id ?? contractId,
        name: contractDetails.filename || contractDetails.name || contractDetails.title || `Contract ${contractId}`,
        uploadedAt: contractDetails.uploaded_at || contractDetails.created_at || contractDetails.uploadedAt || contractDetails.createdAt || '',
        size: contractDetails.size || contractDetails.file_size || contractDetails.storage_size || '',
        status: contractDetails.status || contractDetails.state || '',
        hash: contractDetails.gcs_key || contractDetails.gcsKey || contractDetails.integrity || '',
        uploadedBy: contractDetails.uploaded_by_user || contractDetails.uploadedByUser || contractDetails.owner || '',
      });
    } catch (err) {
      console.error('Failed to load contract details:', err);
      setPageError('Unable to load contract metadata.');
    }
  };

  const loadPdfUrl = async (contractId) => {
    setPdfLoading(true);
    setPdfError(null);
    try {
      const viewRes = await contractService.getContractView(contractId);
      const url = viewRes?.url || viewRes?.file_url || viewRes?.presigned_url || null;
      if (url) {
        setPdfUrl(url);
      } else {
        throw new Error('PDF preview URL unavailable');
      }
    } catch (err) {
      const message = err?.response?.data?.message || err?.response?.data?.detail || err?.message || 'PDF Preview Currently Unavailable';
      console.warn('PDF URL not available:', err?.response?.status || message);
      setPdfUrl(null);
      setPdfError(message);
    } finally {
      setPdfLoading(false);
    }
  };

  const loadFindings = async (contractId) => {
    try {
      const findingsRes = await complianceService.getActiveDashboard(contractId);
      setFindings(Array.isArray(findingsRes) ? findingsRes : []);
    } catch (err) {
      console.warn('Could not load findings:', err);
      setFindings([]);
    }
  };

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setPageError(null);
      await Promise.all([loadContractDetails(id), loadFindings(id), loadPdfUrl(id)]);
      setLoading(false);
    };
    load();
  }, [id]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="space-y-4 h-full flex flex-col"
    >
      {/* Header */}
      <div className="flex items-center gap-3">
        <Link
          to="/contracts"
          className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <FileText className="w-5 h-5 text-blue-500" />
            {contract?.name || `Contract #${id}`}
          </h1>
          <p className="text-xs text-slate-500 font-mono mt-0.5">
            {contract?.hash || 'Unavailable'}
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[2.2fr_1fr]">
        <div className="rounded-xl border border-gray-200 overflow-hidden min-h-[560px] relative bg-white shadow-sm">
          {loading ? (
            <div className="absolute inset-0 flex items-center justify-center">
              <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
            </div>
          ) : pdfLoading ? (
            <div className="absolute inset-0 flex items-center justify-center">
              <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
            </div>
          ) : pdfUrl ? (
            <iframe
              src={pdfUrl}
              title="Contract PDF Viewer"
              className="w-full h-full min-h-[560px] bg-white"
              style={{ border: 'none' }}
            />
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-500 px-6 text-center">
              <FileText className="w-12 h-12 mb-3" />
              <p className="text-sm font-semibold">PDF Preview Currently Unavailable</p>
              <p className="text-xs text-slate-500 mt-2">
                The document will render here once the backend provides a signed URL.
              </p>
              {pdfError && (
                <p className="text-xs text-red-400 mt-2">{pdfError}</p>
              )}
              <button
                type="button"
                onClick={() => loadPdfUrl(id)}
                disabled={pdfLoading}
                className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 text-white text-sm hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Retry Preview
              </button>
            </div>
          )}
        </div>

        <aside className="space-y-4">
          <div className="rounded-xl border border-gray-200 p-5 space-y-4 bg-white shadow-sm">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm text-slate-500 uppercase tracking-wider mb-1">Contract Overview</p>
                <h2 className="text-lg font-semibold text-slate-900">{contract?.name || `Contract #${id}`}</h2>
              </div>
              <Badge variant={contract?.status === 'Completed' ? 'success' : contract?.status === 'Failed' ? 'danger' : contract?.status === 'Validating' ? 'blue' : 'cyan'}>
                {contract?.status || 'Unknown'}
              </Badge>
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm text-slate-500">
              <div>
                <p className="text-xs uppercase tracking-wider">Uploaded</p>
                <p className="mt-1 text-slate-700">{contract?.uploadedAt || 'Unavailable'}</p>
              </div>
              <div>
                  <p className="text-xs uppercase tracking-wider">Uploaded By</p>
                  <p className="mt-1 text-slate-700">{contract?.uploadedBy || 'Unavailable'}</p>
                </div>
                <div>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wider">Findings</p>
                <p className="mt-1 text-slate-700">{findings.length}</p>
              </div>
            </div>

            <div className="grid gap-2 pt-3 border-t border-gray-200 text-sm text-slate-500">
              <span className="flex items-center gap-2">
                <ListChecks className="w-4 h-4 text-cyan-300" />
                AI validation pipeline can be triggered from the compliance module.
              </span>
              <span className="flex items-center gap-2">
                <ExternalLink className="w-4 h-4 text-blue-400" />
                Secure S3 presigned viewer support is enabled in live mode.
              </span>
            </div>

            <div className="flex flex-wrap gap-3 pt-3">
              <Link
                to={`/compliance/${id}`}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors shadow-lg shadow-blue-600/20"
              >
                Run Compliance Audit
              </Link>
              <Link
                to="/contracts"
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 bg-slate-100 text-slate-700 text-sm font-medium rounded-lg border border-gray-200 hover:bg-slate-200 transition-colors"
              >
                Back to Contracts
              </Link>
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 p-5 space-y-4 bg-white shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Findings Summary</h3>
                <p className="text-xs text-slate-500">Highlighted compliance entries from AI audit.</p>
              </div>
              <Badge variant="default">{findings.length} items</Badge>
            </div>

            {findings.length === 0 ? (
              <div className="rounded-xl bg-slate-50 p-4 text-center text-sm text-slate-500">
                No findings are available yet. Run the compliance pipeline for this file.
              </div>
            ) : (
              <div className="space-y-3">
                {findings.slice(0, 4).map((item) => (
                  <div key={item.id || item.clause} className="rounded-xl border border-gray-200 p-4 bg-slate-50">
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-sm text-slate-900 font-medium">{item.clause || item.instruction || 'Finding'}</p>
                      <Badge variant={item.status === 'COMPLIANT' ? 'success' : item.status === 'WARNING' ? 'warning' : 'danger'}>
                        {(item.status || item.satisfied || '').toString().replace('-', ' ') || 'Unknown'}
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-500 mt-2 line-clamp-3">{item.details || item.reason || item.extracted_value || 'No additional details available.'}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>
    </motion.div>
  );
}
