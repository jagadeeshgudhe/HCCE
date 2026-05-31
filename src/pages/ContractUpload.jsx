import { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { toast } from 'react-hot-toast';
import { Upload, FileText, X, Loader2, CheckCircle2 } from 'lucide-react';
import contractService from '../services/contractService';

export default function ContractUpload() {
  const navigate = useNavigate();
  const [file, setFile] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);

  const handleDrag = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files?.[0]) {
      const f = e.dataTransfer.files[0];
      if (f.type === 'application/pdf') {
        setFile(f);
      } else {
        toast.error('Only PDF files are accepted');
      }
    }
  }, []);

  const handleFileSelect = (e) => {
    const f = e.target.files?.[0];
    if (f) {
      if (f.type === 'application/pdf') {
        setFile(f);
      } else {
        toast.error('Only PDF files are accepted');
      }
    }
  };

  const handleUpload = async () => {
    if (!file) return;
    setUploading(true);
    setProgress(0);

    // Simulate progress
    const interval = setInterval(() => {
      setProgress((p) => {
        if (p >= 90) {
          clearInterval(interval);
          return 90;
        }
        return p + Math.random() * 15;
      });
    }, 300);

    try {
      await contractService.uploadContract(file, (progressEvent) => {
        const percent = Math.round((progressEvent.loaded * 100) / (progressEvent.total || 1));
        setProgress(percent);
      });
      clearInterval(interval);
      setProgress(100);
      toast.success('Contract uploaded successfully');
      setTimeout(() => navigate('/contracts'), 1000);
    } catch (e) {
      clearInterval(interval);
      setProgress(0);
      toast.error('Upload failed');
    } finally {
      setUploading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="max-w-2xl mx-auto space-y-6"
    >
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Upload Contract</h1>
        <p className="text-sm text-slate-500 mt-1">
          Upload a PDF document for AI compliance analysis
        </p>
      </div>

      {/* Drop zone */}
      <div
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        className={`rounded-xl border-2 border-dashed p-12 text-center bg-white shadow-sm transition-all cursor-pointer ${
          dragActive
            ? 'border-blue-300 bg-blue-50'
            : 'border-gray-200 hover:border-slate-300'
        }`}
        onClick={() => document.getElementById('file-input').click()}
      >
        <input
          id="file-input"
          type="file"
          accept=".pdf"
          onChange={handleFileSelect}
          className="hidden"
        />
        <Upload
          className={`w-10 h-10 mx-auto mb-4 ${
            dragActive ? 'text-blue-600' : 'text-slate-400'
          }`}
        />
        <p className="text-sm text-slate-600">
          <span className="text-blue-600 font-medium">Click to upload</span> or drag and drop
        </p>
        <p className="text-xs text-slate-500 mt-1">PDF files only, max 50 MB</p>
      </div>

      {/* Selected file */}
      {file && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          className="rounded-xl p-4 border border-gray-200 bg-white shadow-sm"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-blue-50">
                <FileText className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-slate-900 font-medium">{file.name}</p>
                <p className="text-xs text-slate-500">
                  {(file.size / 1024 / 1024).toFixed(2)} MB
                </p>
              </div>
            </div>
            {!uploading && (
              <button
                onClick={() => setFile(null)}
                className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Progress bar */}
          {uploading && (
            <div className="mt-3">
              <div className="w-full h-1.5 bg-gray-200 rounded-full overflow-hidden">
                <motion.div
                  className="h-full bg-blue-600 rounded-full"
                  initial={{ width: 0 }}
                  animate={{ width: `${progress}%` }}
                  transition={{ duration: 0.3 }}
                />
              </div>
              <div className="flex items-center justify-between mt-1.5">
                <span className="text-xs text-slate-500 font-mono">
                  {progress >= 100 ? (
                    <span className="flex items-center gap-1 text-emerald-600">
                      <CheckCircle2 className="w-3 h-3" /> Complete
                    </span>
                  ) : (
                    'Uploading...'
                  )}
                </span>
                <span className="text-xs text-slate-500 font-mono">
                  {Math.round(progress)}%
                </span>
              </div>
            </div>
          )}
        </motion.div>
      )}

      {/* Upload button */}
      {file && !uploading && (
        <button
          onClick={handleUpload}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors shadow-lg shadow-blue-600/20"
        >
          <Upload className="w-4 h-4" />
          Upload & Process
        </button>
      )}

      {uploading && (
        <button
          disabled
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600/50 text-white/70 text-sm font-medium rounded-lg cursor-not-allowed"
        >
          <Loader2 className="w-4 h-4 animate-spin" />
          Processing...
        </button>
      )}
    </motion.div>
  );
}
