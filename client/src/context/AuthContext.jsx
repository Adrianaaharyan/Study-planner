import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import api from '../api/client.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!localStorage.getItem('token')) {
      setLoading(false);
      return;
    }
    api
      .get('/auth/me')
      .then((res) => setUser(res.data.user))
      .catch(() => localStorage.removeItem('token'))
      .finally(() => setLoading(false));
  }, []);

  const handleAuth = (data) => {
    localStorage.setItem('token', data.token);
    setUser(data.user);
    return data.user;
  };

  const login = useCallback(
    (email, password) => api.post('/auth/login', { email, password }).then((r) => handleAuth(r.data)),
    []
  );
  const register = useCallback(
    (name, email, password) =>
      api.post('/auth/register', { name, email, password }).then((r) => handleAuth(r.data)),
    []
  );
  const logout = useCallback(() => {
    localStorage.removeItem('token');
    setUser(null);
  }, []);
  const updateProfile = useCallback(
    (data) => api.put('/auth/me', data).then((r) => {
      setUser(r.data.user);
      return r.data.user;
    }),
    []
  );

  const value = useMemo(
    () => ({ user, loading, login, register, logout, updateProfile }),
    [user, loading, login, register, logout, updateProfile]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
