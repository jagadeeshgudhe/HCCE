import axios from 'axios';
import toast from 'react-hot-toast';

const rawBaseUrl = import.meta.env.VITE_API_BASE_URL || '';
const normalizedBaseUrl = rawBaseUrl.replace(/\/$/, '');
const baseURL = normalizedBaseUrl.endsWith('/api/v1')
  ? normalizedBaseUrl
  : `${normalizedBaseUrl}/api/v1`;

const api = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
  timeout: 15000,
});

const authRoutes = ['/auth/login', '/auth/signup', '/auth/refresh'];

const isAuthRoute = (config) => {
  const url = config?.url || '';
  return authRoutes.some((route) => url.includes(route));
};

const getStoredToken = () => localStorage.getItem('hcce_token');
const getStoredRefresh = () => localStorage.getItem('hcce_refresh_token');
const clearSession = () => {
  localStorage.removeItem('hcce_token');
  localStorage.removeItem('hcce_refresh_token');
  localStorage.removeItem('hcce_user');
};

const refreshAccessToken = async () => {
  const refreshToken = getStoredRefresh();
  if (!refreshToken) throw new Error('Refresh token missing');

  const refreshResponse = await axios.post(
    `${baseURL}/auth/refresh`,
    { refresh_token: refreshToken },
    {
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
    }
  );

  const newToken =
    refreshResponse.data?.access_token ||
    refreshResponse.data?.token ||
    refreshResponse.data?.accessToken ||
    refreshResponse.data?.auth_token;
  const newRefresh =
    refreshResponse.data?.refresh_token ||
    refreshResponse.data?.refreshToken ||
    refreshToken;

  if (!newToken) {
    throw new Error('Unable to refresh session');
  }

  localStorage.setItem('hcce_token', newToken);
  localStorage.setItem('hcce_refresh_token', newRefresh);
  return newToken;
};

api.interceptors.request.use(
  (config) => {
    config.headers = config.headers || {};
    config.headers.Accept = 'application/json';
    if (!config.headers['Content-Type']) {
      config.headers['Content-Type'] = 'application/json';
    }

    const token = getStoredToken();
    if (isAuthRoute(config)) {
      delete config.headers.Authorization;
      if (import.meta.env.DEV) {
        console.debug('[axios] skipping auth header for auth route:', config.url);
      }
      return config;
    }

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const requestConfig = error.config || {};
    const originalRequest = requestConfig;

    if (isAuthRoute(requestConfig)) {
      return Promise.reject(error);
    }

    if (error.response) {
      const { status } = error.response;

      if (import.meta.env.DEV) {
        console.debug('[axios] response error', {
          url: requestConfig.url,
          method: requestConfig.method,
          status,
          data: error.response.data,
          headers: error.response.headers,
        });
      }

      if (status === 401 && !requestConfig._retry) {
        requestConfig._retry = true;
        try {
          const refreshedToken = await refreshAccessToken();
          originalRequest.headers.Authorization = `Bearer ${refreshedToken}`;
          return api(originalRequest);
        } catch (refreshError) {
          clearSession();
          window.location.href = '/login';
          return Promise.reject(refreshError);
        }
      }

      if (status === 403) {
        toast.error('You do not have permission to access this resource.');
      }

      if (status === 502) {
        toast.error('Backend service temporarily unavailable. Please try again later.');
      }

      if (status === 500) {
        toast.error('Server error. Please try again later.');
      }

      const errorData = error.response.data || {};
      const errorMessage =
        errorData.detail ||
        errorData.message ||
        errorData.error ||
        errorData.error_description ||
        'An error occurred while processing your request.';

      toast.error(errorMessage);
    } else if (error.request) {
      toast.error('Network error. Please check your connection.');
    } else {
      toast.error('An error occurred. Please try again.');
    }

    return Promise.reject(error);
  }
);

export default api;
