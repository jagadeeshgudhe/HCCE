import { createContext, useState, useEffect, useCallback } from 'react';
import authService from '../services/authService';

export const AuthContext = createContext(null);

const AUTH_TOKEN_KEY = 'hcce_token';
const AUTH_REFRESH_KEY = 'hcce_refresh_token';
const AUTH_USER_KEY = 'hcce_user';
const REMEMBER_USERNAME_KEY = 'hcce_remembered_username';

const getNormalizedRoles = (profile) => {
  if (!profile) return [];
  if (Array.isArray(profile.roles)) return profile.roles;
  if (typeof profile.role === 'string') return [profile.role];
  return [];
};

const isAdminProfile = (profile) =>
  getNormalizedRoles(profile).some((role) =>
    String(role).toLowerCase().includes('admin') || String(role).toLowerCase().includes('auditor')
  );

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(null);
  const [refreshToken, setRefreshToken] = useState(null);
  const [user, setUser] = useState(null);
  const [initializing, setInitializing] = useState(true);
  const [loading, setLoading] = useState(false);

  const restoreSession = useCallback(() => {
    const savedToken = localStorage.getItem(AUTH_TOKEN_KEY);
    const savedRefresh = localStorage.getItem(AUTH_REFRESH_KEY);
    const savedUser = localStorage.getItem(AUTH_USER_KEY);

    if (savedToken) {
      setToken(savedToken);
    }
    if (savedRefresh) {
      setRefreshToken(savedRefresh);
    }
    if (savedUser) {
      try {
        setUser(JSON.parse(savedUser));
      } catch {
        setUser({ username: savedUser });
      }
    }
    setInitializing(false);
  }, []);

  useEffect(() => {
    restoreSession();
  }, [restoreSession]);

  const setSession = (accessToken, refreshTokenValue, userProfile) => {
    setToken(accessToken);
    setRefreshToken(refreshTokenValue);
    setUser(userProfile || null);
    localStorage.setItem(AUTH_TOKEN_KEY, accessToken);
    if (refreshTokenValue) {
      localStorage.setItem(AUTH_REFRESH_KEY, refreshTokenValue);
    }
    if (userProfile) {
      localStorage.setItem(AUTH_USER_KEY, JSON.stringify(userProfile));
    } else {
      localStorage.removeItem(AUTH_USER_KEY);
    }
  };

  const clearSession = () => {
    setToken(null);
    setRefreshToken(null);
    setUser(null);
    localStorage.removeItem(AUTH_TOKEN_KEY);
    localStorage.removeItem(AUTH_REFRESH_KEY);
    localStorage.removeItem(AUTH_USER_KEY);
  };

  const extractToken = (data) => {
    if (!data) return null;
    return (
      data.access_token ||
      data.token ||
      data.accessToken ||
      data.auth_token ||
      data?.data?.access_token ||
      data?.data?.token ||
      data?.data?.accessToken
    );
  };

  const extractRefreshToken = (data) => {
    if (!data) return null;
    return (
      data.refresh_token ||
      data.refreshToken ||
      data?.data?.refresh_token ||
      data?.data?.refreshToken ||
      null
    );
  };

  const extractUser = (data, username) => {
    if (!data) return username ? { username } : null;
    return (
      data.user ||
      data.profile ||
      data?.data?.user ||
      data?.data?.profile ||
      (username ? { username } : null)
    );
  };

  const login = async (username, password, rememberMe = false) => {
    clearSession();
    setLoading(true);
    try {
      const response = await authService.login(username, password);
      const accessToken = extractToken(response);
      const refreshTokenValue = extractRefreshToken(response);
      const userProfile = extractUser(response, username);

      if (!accessToken) {
        throw new Error('Authentication token not received from server.');
      }

      setSession(accessToken, refreshTokenValue, userProfile);

      if (rememberMe) {
        localStorage.setItem(REMEMBER_USERNAME_KEY, username);
      } else {
        localStorage.removeItem(REMEMBER_USERNAME_KEY);
      }

      return response;
    } catch (error) {
      console.error('Login failed', error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const signup = async (username, email, password) => {
    setLoading(true);
    try {
      const response = await authService.signup(username, email, password);
      return response;
    } catch (error) {
      console.error('Signup failed', error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    setLoading(true);
    try {
      await authService.logout().catch(() => {});
    } finally {
      clearSession();
      setLoading(false);
    }
  };

  const value = {
    token,
    refreshToken,
    user,
    loading,
    initializing,
    isAuthenticated: Boolean(token),
    isAdmin: Boolean(user && isAdminProfile(user)),
    login,
    signup,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
