import api from '../api/axios';

const normalizeArray = (data, key) => {
  if (Array.isArray(data)) return data;
  if (data?.results && Array.isArray(data.results)) return data.results;
  if (data?.data && Array.isArray(data.data)) return data.data;
  if (data?.[key] && Array.isArray(data[key])) return data[key];
  return [];
};

const adminService = {
  getUsersList: async () => {
    const response = await api.get('/admin/users/list');
    return normalizeArray(response.data, 'users');
  },

  getUsers: async () => {
    return adminService.getUsersList();
  },

  suspendUser: async (targetUserId, suspended) => {
    const response = await api.put('/admin/users/suspend', {
      target_user_id: targetUserId,
      suspended,
    });
    return response.data;
  },

  toggleUserStatus: async (targetUserId, setActive) => {
    return adminService.suspendUser(targetUserId, !setActive);
  },

  getInstructionsList: async () => {
    const response = await api.get('/admin/instructions_list');
    return normalizeArray(response.data, 'instructions');
  },

  getComplianceSystems: async () => {
    const response = await api.get('/compliance/systems');
    return normalizeArray(response.data, 'systems');
  },

  addInstruction: async ({ instruction, description, system_id }) => {
    const response = await api.post('/admin/compliance/instructions/add', {
      instruction,
      description,
      system_id,
    });
    return response.data;
  },

  updateInstructionStatus: async ({ instruction_id, active }) => {
    const response = await api.put('/admin/compliance/instructions/status', {
      instruction_id,
      active,
    });
    return response.data;
  },

  updateContractVisibility: async (contractId, visible) => {
    const response = await api.put('/admin/contracts/visibility', {
      contract_id: contractId,
      visible,
    });
    return response.data;
  },

  removeContract: async (contractId) => {
    const response = await api.delete('/admin/contracts/remove', {
      data: { contract_id: contractId },
    });
    return response.data;
  },

  purgeComplianceResults: async () => {
    const response = await api.delete('/admin/compliance/purge-results');
    return response.data;
  },

  getGlobalActivity: async () => {
    const response = await api.get('/audit/global-activity');
    return response.data;
  },
};

export default adminService;
