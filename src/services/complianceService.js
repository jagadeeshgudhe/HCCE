import api from '../api/axios';

const normalizeArray = (data, key) => {
  if (Array.isArray(data)) return data;
  if (data?.results && Array.isArray(data.results)) return data.results;
  if (data?.[key] && Array.isArray(data[key])) return data[key];
  if (data?.data && Array.isArray(data.data)) return data.data;
  return [];
};

const complianceService = {
  getActiveDashboard: async (contractId) => {
    const response = await api.get('/compliance/active-dashboard', {
      params: { contract_id: contractId },
    });
    console.log('[complianceService] active-dashboard response.data.results.length', response.data?.results?.length ?? 0);
    return normalizeArray(response.data, 'findings');
  },

  runValidation: async (contractId, selectedInstructions = [], adHocInstructions = [], freshValidation = false) => {
    const response = await api.post('/compliance/validate', {
      contract_id: Number(contractId),
      selected_instructions: selectedInstructions,
      ad_hoc_instructions: adHocInstructions,
      fresh_validation: freshValidation,
    });
    return response.data;
  },

  editResult: async ({ result_id, satisfied, reason, edit_comments, confidence, extracted_value, pagenum }) => {
    const payload = { result_id };
    if (satisfied !== undefined) payload.satisfied = satisfied;
    if (reason !== undefined) payload.reason = reason;
    if (edit_comments !== undefined) payload.edit_comments = edit_comments;
    if (confidence !== undefined) payload.confidence = confidence;
    if (extracted_value !== undefined) payload.extracted_value = extracted_value;
    if (pagenum !== undefined) payload.pagenum = pagenum;

    const response = await api.put('/compliance/edit', payload);
    return response.data;
  },

  getInstructions: async () => {
    const response = await api.get('/compliance/instructions');
    return normalizeArray(response.data, 'instructions');
  },
};

export default complianceService;
