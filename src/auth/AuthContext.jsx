// Application-wide authentication state.
// Restores the session from storage on load, exposes login/logout, and wires
// the API client's "session expired" callback to a redirect back to /login.

import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { setOnAuthFailure } from '../api/client';
import { tokenStorage } from './tokenStorage';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const navigate = useNavigate();
  const [user, setUser] = useState(() => tokenStorage.getUser());
  // `loading` guards the initial synchronous restore; kept for future async checks.
  const [loading] = useState(false);

  // When the client can't recover a session, clear state and bounce to login
  // with an informational reason so the user understands why.
  useEffect(() => {
    setOnAuthFailure(() => {
      setUser(null);
      navigate('/login?reason=session-expired', { replace: true });
    });
  }, [navigate]);

  async function login(email, password) {
    const { data } = await api.post(
      '/api/auth/login',
      { email, password },
      { skipAuth: true }
    );
    const profile = {
      userID: data.userID,
      name: data.name,
      role: data.role,
      instituteID: data.instituteID,
    };
    tokenStorage.setSession({
      accessToken: data.accessToken,
      refreshToken: data.refreshToken,
      user: profile,
    });
    setUser(profile);
    return profile;
  }

  function logout() {
    tokenStorage.clear();
    setUser(null);
    navigate('/login', { replace: true });
  }

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      loading,
      login,
      logout,
    }),
    [user, loading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
