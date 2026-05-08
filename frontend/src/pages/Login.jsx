import { useState } from 'react';
import { SignIn, useAuth as useClerkAuth } from '@clerk/clerk-react';
import { Navigate, Link } from 'react-router-dom';
import { useAuth } from '../AuthContext';

export default function Login() {
  const { isSignedIn } = useClerkAuth();
  const { user, loading, studentLogin } = useAuth();
  const [tab, setTab] = useState('faculty'); // 'faculty' | 'student'
  const [studentId, setStudentId] = useState('');
  const [password, setPassword]   = useState('');
  const [error, setError]         = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (loading) {
    return (
      <div className="auth-page">
        <div style={{ zIndex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <div className="spinner-modern" style={{ width: 40, height: 40, border: '3px solid rgba(255,255,255,0.3)', borderTopColor: 'white', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
          <p style={{ color: 'white', marginTop: '1rem', fontFamily: '"Outfit", sans-serif' }}>Authenticating...</p>
        </div>
      </div>
    );
  }

  if (user) {
    return <Navigate to={user.role === 'FACULTY' ? '/faculty/dashboard' : '/student/dashboard'} replace />;
  }

  if (isSignedIn && !user) {
    // Still loading after Clerk sign-in — show spinner, not error
    // (the retry in AuthContext will resolve this)
    return (
      <div className="auth-page">
        <div style={{ zIndex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <div className="spinner-modern" style={{ width: 40, height: 40, border: '3px solid rgba(255,255,255,0.3)', borderTopColor: 'white', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
          <p style={{ color: 'white', marginTop: '1rem', fontFamily: '"Outfit", sans-serif' }}>Connecting to database...</p>
        </div>
      </div>
    );
  }

  const handleStudentLogin = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await studentLogin(studentId.trim(), password);
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid Student ID or password');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div style={{ zIndex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%', maxWidth: 480 }}>

        {/* Tab switcher */}
        <div style={{ display: 'flex', background: 'rgba(255,255,255,0.15)', borderRadius: 12, padding: 4, marginBottom: 24, backdropFilter: 'blur(10px)' }}>
          {['faculty', 'student'].map(t => (
            <button key={t} onClick={() => { setTab(t); setError(''); }}
              style={{ padding: '10px 28px', borderRadius: 10, border: 'none', cursor: 'pointer', fontFamily: '"Outfit", sans-serif', fontWeight: 600, fontSize: '0.95rem', transition: 'all 0.2s',
                background: tab === t ? 'white' : 'transparent',
                color: tab === t ? '#0f172a' : 'rgba(255,255,255,0.85)',
                boxShadow: tab === t ? '0 2px 8px rgba(0,0,0,0.12)' : 'none' }}>
              {t === 'faculty' ? '👨‍🏫 Faculty' : '🎓 Student'}
            </button>
          ))}
        </div>

        {/* Faculty — Clerk SignIn */}
        {tab === 'faculty' && (
          <SignIn routing="path" path="/login" signUpUrl="/sign-up"
            appearance={{
              variables: { colorPrimary: '#f97316', colorText: '#111827', fontFamily: '"Outfit", sans-serif' },
              elements: {
                card: { boxShadow: '0 10px 40px -10px rgba(0,0,0,0.08)', borderRadius: 20, padding: 40, border: '1px solid #e5e7eb', background: 'rgba(255,255,255,0.95)', backdropFilter: 'blur(10px)' },
                formButtonPrimary: { backgroundColor: '#0f172a', color: 'white', height: 44, fontSize: 15, fontWeight: 600 },
                formFieldInput: { height: 44, borderRadius: 8, borderColor: '#e2e8f0' },
                headerTitle: { fontSize: '1.75rem', fontWeight: 700, color: '#0f172a' },
                headerSubtitle: { color: '#64748b', fontSize: '0.95rem' },
              }
            }}
          />
        )}

        {/* Student — ID + Password */}
        {tab === 'student' && (
          <div style={{ background: 'rgba(255,255,255,0.95)', borderRadius: 20, padding: 40, width: '100%', boxShadow: '0 10px 40px -10px rgba(0,0,0,0.08)', backdropFilter: 'blur(10px)' }}>
            <h2 style={{ fontFamily: '"Outfit", sans-serif', fontWeight: 700, fontSize: '1.75rem', color: '#0f172a', marginBottom: 8 }}>Student Login</h2>
            <p style={{ color: '#64748b', fontFamily: '"Outfit", sans-serif', marginBottom: 28, fontSize: '0.95rem' }}>Sign in with your Student ID and password</p>

            {error && (
              <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, padding: '10px 14px', color: '#dc2626', marginBottom: 20, fontFamily: '"Outfit", sans-serif', fontSize: '0.9rem' }}>
                {error}
              </div>
            )}

            <form onSubmit={handleStudentLogin}>
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', fontFamily: '"Outfit", sans-serif', fontWeight: 600, color: '#374151', marginBottom: 6, fontSize: '0.9rem' }}>Student ID</label>
                <input type="text" value={studentId} onChange={e => setStudentId(e.target.value)}
                  placeholder="e.g. STU2024001" required
                  style={{ width: '100%', height: 44, borderRadius: 8, border: '1px solid #e2e8f0', padding: '0 14px', fontFamily: '"Outfit", sans-serif', fontSize: '0.95rem', outline: 'none', boxSizing: 'border-box' }} />
              </div>
              <div style={{ marginBottom: 24 }}>
                <label style={{ display: 'block', fontFamily: '"Outfit", sans-serif', fontWeight: 600, color: '#374151', marginBottom: 6, fontSize: '0.9rem' }}>Password</label>
                <input type="password" value={password} onChange={e => setPassword(e.target.value)}
                  placeholder="Enter your password" required
                  style={{ width: '100%', height: 44, borderRadius: 8, border: '1px solid #e2e8f0', padding: '0 14px', fontFamily: '"Outfit", sans-serif', fontSize: '0.95rem', outline: 'none', boxSizing: 'border-box' }} />
              </div>
              <button type="submit" disabled={submitting}
                style={{ width: '100%', height: 44, background: '#0f172a', color: 'white', border: 'none', borderRadius: 8, fontFamily: '"Outfit", sans-serif', fontWeight: 600, fontSize: '0.95rem', cursor: submitting ? 'not-allowed' : 'pointer', opacity: submitting ? 0.7 : 1 }}>
                {submitting ? 'Signing in...' : 'Sign In'}
              </button>
            </form>

            <p style={{ textAlign: 'center', marginTop: 20, fontFamily: '"Outfit", sans-serif', color: '#64748b', fontSize: '0.85rem' }}>
              New student? Ask your faculty for the <strong>class join link</strong>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
