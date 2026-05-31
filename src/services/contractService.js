import api from '../api/axios';

const normalizeContractList = (data) => {
  if (Array.isArray(data)) return data;
  if (data?.contracts && Array.isArray(data.contracts)) return data.contracts;
  if (data?.data && Array.isArray(data.data)) return data.data;
  return [];
};

const contractService = {
  listContracts: async () => {
    const response = await api.get('/contracts/list');
    return normalizeContractList(response.data);
  },

  getContractView: async (contractId) => {
    const response = await api.get('/contracts/view', {
      params: { contract_id: contractId },
    });
    return response.data;
  },

  updateContract: async (contractId, payload) => {
    const response = await api.put(`/contracts/${contractId}`, payload);
    return response.data;
  },

  deleteContract: async (contractId) => {
    const response = await api.delete(`/contracts/${contractId}`);
    return response.data;
  },

  uploadContract: async (file, onUploadProgress) => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await api.post('/contracts/upload', formData, {
      onUploadProgress,
    });
    return response.data;
  },
};

export default contractService;
