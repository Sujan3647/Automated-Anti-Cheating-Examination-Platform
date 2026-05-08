import { createContext, useContext, useState, useEffect, useRef } from 'react';
import { useAuth as useClerkAuth, useUser } from '@clerk/clerk-react';
import { authAPI } from './api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const { getToken, isLoaded, isSignedIn } = useClerkAuth();
  const { user: clerkUser } = useUser();
  const [user, setUser]       = useState(null);
  const [loading, setLoading] = useState(true);
  const refreshTimer = useRef(null);

  // ── Main sync effect ────────────────────────────────────────────────────
  useEffect(() => {
    const syncUser = async () => {
      // Student local JWT — restore immediately
      const storedToken = localStorage.getItem('token');
      const storedUser  = localStorage.getItem('studentUser');
      if (storedToken && storedUser) {
        try {
          setUser(JSON.parse(storedUser));
          setLoading(false);
          return;
        } catch { /* corrupt — fall through */ }
      }

      if (!isLoaded) return;

      if (isSignedIn && clerkUser) {
        try {
          // Always get a FRESH Clerk token (they expire ~60s)
          const token = await getToken();
          localStorage.setItem('token', token);
          const res = await authAPI.me();
          setUser(res.data.data);
        } catch (err) {
          console.error('Sync failed, retrying…', err);
          setTimeout(async () => {
            try {
              const token = await getToken();
              localStorage.setItem('token', token);
              const res = await authAPI.me();
              setUser(res.data.data);
            } catch { setUser(null); }
          }, 2000);
        }
      } else {
        setUser(null);
        localStorage.removeItem('token');
        localStorage.removeItem('studentUser');
      }
      setLoading(false);
    };

    syncUser();
  }, [isLoaded, isSignedIn, clerkUser]); // eslint-disable-line

  // ── Refresh Clerk token every 50s so it never expires mid-session ───────
  useEffect(() => {
    if (!isSignedIn || !isLoaded) {
      clearInterval(refreshTimer.current);
      return;
    }
    refreshTimer.current = setInterval(async () => {
      try {
        const token = await getToken();
        if (token) localStorage.setItem('token', token);
      } catch { /* silent */ }
    }, 50 * 1000);
    return () => clearInterval(refreshTimer.current);
  }, [isSignedIn, isLoaded, getToken]);

  // ── Student login ────────────────────────────────────────────────────────
  const studentLogin = async (studentId, password) => {
    const res = await authAPI.studentLogin({ studentId, password });
    const data = res.data.data;
    localStorage.setItem('token', data.token);
    localStorage.setItem('studentUser', JSON.stringify(data));
    setUser(data);
    return data;
  };

  // ── Class join ───────────────────────────────────────────────────────────
  const joinClass = async (classJoinCode, studentId, password, name) => {
    const res = await authAPI.joinClass({ classJoinCode, studentId, password, name });
    const data = res.data.data;
    localStorage.setItem('token', data.token);
    localStorage.setItem('studentUser', JSON.stringify(data));
    setUser(data);
    return data;
  };

  // ── Invite accept ────────────────────────────────────────────────────────
  const acceptInvite = async (token, password) => {
    const res = await authAPI.acceptInvite({ token, password });
    const data = res.data.data;
    localStorage.setItem('token', data.token);
    localStorage.setItem('studentUser', JSON.stringify(data));
    setUser(data);
    return data;
  };

  // ── Logout (Clerk sign-out handled in Layout for faculty) ────────────────
  const logout = () => {
    setUser(null);
    localStorage.removeItem('token');
    localStorage.removeItem('studentUser');
    clearInterval(refreshTimer.current);
  };

  return (
    <AuthContext.Provider value={{ user, loading, studentLogin, joinClass, acceptInvite, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
