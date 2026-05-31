import api from '../api/axios';

const normalizeArray = (data, key) => {
  if (Array.isArray(data)) return data;
  if (data?.[key] && Array.isArray(data[key])) return data[key];
  if (data?.data && Array.isArray(data.data)) return data.data;
  return [];
};

const auditService = {
  getFileAuditHistory: async (contractId) => {
    const response = await api.get('/compliance/file-audit-history', {
      params: { contract_id: contractId },
    });
    return normalizeArray(response.data, 'audit_trail');
  },
};

export default auditService;
