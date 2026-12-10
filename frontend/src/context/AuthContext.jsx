import React, { createContext, useContext, useState, useEffect } from 'react';
import { isValidGmail, validatePasswordStrength } from '../utils/validators';
import {
  authLogin,
  authAdminLogin,
  authRegister,
  authGoogle,
  authGetMe,
  authRefreshSession,
  authLogout,
  setAuthAccessToken,
  getAuthAccessToken,
  clearAuthTokens,
  API_BASE_URL
} from '../services/api';

const AuthContext = createContext(null);

export function extractApiError(err, fallback = 'Authentication request failed.') {
  if (!err) return fallback;
  if (!err.response) {
    if (err.code === 'ECONNABORTED') {
      return 'Authentication server took too long to respond (waking up). Please click Sign In again.';
    }
    return 'Unable to reach authentication server. Please wait a few seconds for the backend server to wake up or ensure it is running.';
  }
  const detail = err.response?.data?.detail;
  if (typeof detail === 'string' && detail.trim()) {
    return detail;
  }
  if (Array.isArray(detail) && detail.length > 0) {
    return detail.map((item) => item?.msg || JSON.stringify(item)).join(' ');
  }
  if (detail && typeof detail === 'object') {
    return detail.msg || detail.message || fallback;
  }
  const status = err.response?.status;
  if (status === 500 && !detail) {
    return 'Backend server returned an unexpected 500 response (or local proxy cannot reach port 8000). Please ensure the backend server is running.';
  }
  return err.message || fallback;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Verify active JWT or HttpOnly refresh cookie strictly with backend (no offline localStorage trust)
  useEffect(() => {
    if (API_BASE_URL) {
      fetch(`${API_BASE_URL}/health`, { mode: 'cors' }).catch(() => {});
    }
    // Remove any legacy insecure localStorage keys immediately
    try {
      localStorage.removeItem('agriai_jwt_token');
      localStorage.removeItem('agriai_active_session');
    } catch {
      // ignore
    }

    async function verifyStoredSession() {
      const token = getAuthAccessToken();
      if (token) {
        try {
          const verifiedUser = await authGetMe();
          if (verifiedUser && verifiedUser.email) {
            setUser(verifiedUser);
            setLoading(false);
            return;
          }
        } catch (err) {
          const status = err.response?.status;
          if (status === 401 || status === 403 || status === 404) {
            clearAuthTokens();
          }
        }
      }

      // Attempt HttpOnly cookie refresh if tab token is absent or expired
      try {
        const refreshed = await authRefreshSession();
        if (refreshed && refreshed.token && refreshed.user) {
          setAuthAccessToken(refreshed.token);
          setUser(refreshed.user);
          setLoading(false);
          return;
        }
      } catch {
        clearAuthTokens();
      }

      setUser(null);
      setLoading(false);
    }

    verifyStoredSession();
  }, []);

  const login = async (email, password) => {
    const cleanEmail = email.trim().toLowerCase();

    if (!isValidGmail(cleanEmail)) {
      return {
        success: false,
        error: 'Authentication requires a valid Gmail account (e.g. yourname@gmail.com).'
      };
    }

    if (!password || password.length < 6) {
      return {
        success: false,
        error: 'Please enter your password (minimum 6 characters).'
      };
    }

    // Call Backend JWT Login Endpoint
    try {
      const response = await authLogin(cleanEmail, password);
      if (response && response.token && response.user) {
        setAuthAccessToken(response.token);
        setUser(response.user);
        return { success: true, user: response.user };
      }
    } catch (err) {
      return { success: false, error: extractApiError(err, 'Login failed. Please check your credentials.') };
    }

    return { success: false, error: 'Authentication could not be established with backend.' };
  };

  const register = async (userData) => {
    const cleanEmail = userData.email.trim().toLowerCase();

    if (!isValidGmail(cleanEmail)) {
      return {
        success: false,
        error: 'Please use a valid Gmail address (@gmail.com) for authentication.'
      };
    }

    if (!userData.fullName || userData.fullName.trim().length < 2) {
      return { success: false, error: 'Please enter your real full name.' };
    }

    const pwdCheck = validatePasswordStrength(userData.password, cleanEmail);
    if (!pwdCheck.valid) {
      return { success: false, error: pwdCheck.error };
    }

    // Call Backend JWT Registration Endpoint
    try {
      const response = await authRegister({
        fullName: userData.fullName.trim(),
        email: cleanEmail,
        password: userData.password,
        farmName: userData.farmName?.trim() || 'Grower Farm',
        acreage: userData.acreage?.trim() || '1 Acre',
        region: userData.region?.trim() || 'Onion Cultivation Sector'
      });

      if (response && response.token && response.user) {
        setAuthAccessToken(response.token);
        setUser(response.user);
        return { success: true, user: response.user };
      }
    } catch (err) {
      return { success: false, error: extractApiError(err, 'Registration failed. Please try again.') };
    }

    return { success: false, error: 'Unable to register account with backend.' };
  };

  const loginWithGoogle = async (googleUserPayload) => {
    let email = googleUserPayload?.email?.trim().toLowerCase();
    let name = googleUserPayload?.name?.trim() || 'Google User';

    if (!email || !isValidGmail(email)) {
      return {
        success: false,
        error: 'Google authentication failed: Account must have a valid @gmail.com address.'
      };
    }

    // Call Backend JWT Google Auth Endpoint
    try {
      const response = await authGoogle({
        email,
        fullName: name,
        authProvider: 'google',
        farmName: googleUserPayload?.farmName || `${name.split(' ')[0]}'s Farm`,
        credential: googleUserPayload?.credential
      });

      if (response && response.token && response.user) {
        setAuthAccessToken(response.token);
        setUser(response.user);
        return { success: true, user: response.user };
      }
    } catch (err) {
      return { success: false, error: extractApiError(err, 'Google OAuth failed with backend.') };
    }

    return { success: false, error: 'Google authentication could not be completed.' };
  };

  const logout = () => {
    authLogout();
    setUser(null);
  };

  const adminLogin = async (email, password) => {
    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      return { success: false, error: 'Please enter both administrator email and password.' };
    }

    try {
      const response = await authAdminLogin(cleanEmail, password);
      if (response && response.token && response.user) {
        setAuthAccessToken(response.token);
        setUser(response.user);
        return { success: true, user: response.user };
      }
    } catch (err) {
      return { success: false, error: extractApiError(err, 'Administrator authentication failed.') };
    }

    return { success: false, error: 'Administrator authentication could not be completed.' };
  };

  const isAdmin = !!(user && (
    (user.role || '').toLowerCase() === 'admin' ||
    (user.role || '').toLowerCase() === 'administrator'
  ));

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isAdmin,
        loading,
        login,
        adminLogin,
        register,
        loginWithGoogle,
        logout
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
