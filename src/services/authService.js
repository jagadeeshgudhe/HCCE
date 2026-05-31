import api from '../api/axios';

const authService = {
  signup: async (username, email, password) => {
    const response = await api.post('/auth/signup', { username, email, password });
    return response.data;
  },

  login: async (username, password) => {
    try {
      const response = await api.post('/auth/login', { username, password });
      return response.data;
    } catch (error) {
      if (import.meta.env.DEV) {
        console.error('[authService] login failed', {
          endpoint: '/auth/login',
          payload: { username, password: '••••••••' },
          status: error?.response?.status,
          responseData: error?.response?.data,
        });
      }
      throw error;
    }
  },

  refreshToken: async (refreshToken) => {
    const response = await api.post('/auth/refresh', { refresh_token: refreshToken });
    return response.data;
  },

  logout: async () => {
    const response = await api.post('/auth/logout');
    return response.data;
  },
};

export default authService;
