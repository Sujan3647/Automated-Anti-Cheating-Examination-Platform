import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import { authAPI } from '../api';

export default function JoinClass() {
  const { code } = useParams();
  const navigate  = useNavigate();
  const { joinClass, user } = useAuth();

  const [classInfo, setClassInfo]   = useState(null);
  const [loadError, setLoadError]   = useState('');
  const [loading, setLoading]       = useState(true);

  const [studentId, setStudentId]   = useState('');
  const [name, setName]             = useState('');
  const [password, setPassword]     = useState('');
  const [confirm, setConfirm]       = useState('');
  const [error, setError]           = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Redirect if already logged in
  useEffect(() => {
    if (user) navigate(user.role === 'FACULTY' ? '/faculty/dashboard' : '/student/dashboard', { replace: true });
  }, [user]);

  // Validate the join code
  useEffect(() => {
    authAPI.validateClassCode(code)
      .then(res => { setClassInfo(res.data.data); setLoading(false); })
      .catch(err => { setLoadError(err.response?.data?.message || 'Invalid or expired class link'); setLoading(false); });
  }, [code]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (password.length < 6) { setError('Password must be at least 6 characters'); return; }
    if (password !== confirm) { setError('Passwords do not match'); return; }
    if (!studentId.trim())    { setError('Student ID is required'); return; }
    setSubmitting(true);
    try {
      await joinClass(code, studentId.trim(), password, name.trim());
      navigate('/student/dashboard', { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to join class');
    } finally {
      setSubmitting(false);
    }
  };

  // ── Loading ──
  if (loading) return (
    <div className="auth-page">
      <div style={{ zIndex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <div className="spinner-modern" style={{ width: 40, height: 40, border: '3px solid rgba(255,255,255,0.3)', borderTopColor: 'white', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
        <p style={{ color: 'white', marginTop: '1rem', fontFamily: '"Outfit", sans-serif' }}>Verifying class link...</p>
      </div>
    </div>
  );

  // ── Invalid link ──
  if (loadError) return (
    <div className="auth-page">
      <div style={{ zIndex: 1, background: 'rgba(255,255,255,0.95)', padding: 40, borderRadius: 20, textAlign: 'center', maxWidth: 400 }}>
        <div style={{ fontSize: '3rem', marginBottom: 16 }}>❌</div>
        <h2 style={{ fontFamily: '"Outfit", sans-serif', color: '#0f172a' }}>Invalid Link</h2>
        <p style={{ color: '#64748b', fontFamily: '"Outfit", sans-serif' }}>{loadError}</p>
        <Link to="/login" style={{ display: 'inline-block', marginTop: 20, padding: '10px 24px', background: '#0f172a', color: 'white', borderRadius: 8, textDecoration: 'none', fontFamily: '"Outfit", sans-serif' }}>
          Go to Login
        </Link>
      </div>
    </div>
  );

  // ── Link closed by faculty ──
  if (classInfo && classInfo.joinEnabled === false) return (
    <div className="auth-page">
      <div style={{ zIndex: 1, background: 'rgba(255,255,255,0.95)', padding: 40, borderRadius: 20, textAlign: 'center', maxWidth: 420 }}>
        <div style={{ fontSize: '3rem', marginBottom: 16 }}>🔒</div>
        <h2 style={{ fontFamily: '"Outfit", sans-serif', color: '#0f172a' }}>Registrations Closed</h2>
        <p style={{ color: '#64748b', fontFamily: '"Outfit", sans-serif', marginTop: 8 }}>
          {classInfo.facultyName
            ? `${classInfo.facultyName}'s class is not accepting new students right now.`
            : 'This class is not accepting new students right now.'}
        </p>
        <p style={{ color: '#94a3b8', fontFamily: '"Outfit", sans-serif', fontSize: '0.85rem', marginTop: 8 }}>
          Contact your faculty to get access.
        </p>
        <Link to="/login" style={{ display: 'inline-block', marginTop: 20, padding: '10px 24px', background: '#0f172a', color: 'white', borderRadius: 8, textDecoration: 'none', fontFamily: '"Outfit", sans-serif' }}>
          Go to Login
        </Link>
      </div>
    </div>
  );

  // ── Registration form ──
  return (
    <div className="auth-page">
      <div style={{ zIndex: 1, width: '100%', maxWidth: 460 }}>
        <div style={{ background: 'rgba(255,255,255,0.95)', borderRadius: 20, padding: 40, boxShadow: '0 10px 40px -10px rgba(0,0,0,0.12)', backdropFilter: 'blur(10px)' }}>

          <div style={{ textAlign: 'center', marginBottom: 28 }}>
            <div style={{ fontSize: '2.5rem', marginBottom: 8 }}>🎓</div>
            <h2 style={{ fontFamily: '"Outfit", sans-serif', fontWeight: 700, fontSize: '1.6rem', color: '#0f172a', margin: 0 }}>
              Join Class
            </h2>
            <p style={{ color: '#64748b', fontFamily: '"Outfit", sans-serif', marginTop: 6, fontSize: '0.9rem' }}>
              {classInfo?.facultyName ? `Faculty: ${classInfo.facultyName}` : 'Create your student account'}
            </p>
          </div>

          {error && (
            <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, padding: '10px 14px', color: '#dc2626', marginBottom: 20, fontFamily: '"Outfit", sans-serif', fontSize: '0.9rem' }}>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', fontFamily: '"Outfit", sans-serif', fontWeight: 600, color: '#374151', marginBottom: 6, fontSize: '0.9rem' }}>
                Student ID <span style={{ color: '#ef4444' }}>*</span>
              </label>
              <input type="text" value={studentId} onChange={e => setStudentId(e.target.value)}
                placeholder="e.g. STU2024001" required
                style={{ width: '100%', height: 44, borderRadius: 8, border: '1px solid #e2e8f0', padding: '0 14px', fontFamily: '"Outfit", sans-serif', fontSize: '0.95rem', outline: 'none', boxSizing: 'border-box' }} />
              <p style={{ margin: '4px 0 0', fontSize: '0.78rem', color: '#94a3b8', fontFamily: '"Outfit", sans-serif' }}>
                This will be your login ID — choose carefully
              </p>
            </div>

            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', fontFamily: '"Outfit", sans-serif', fontWeight: 600, color: '#374151', marginBottom: 6, fontSize: '0.9rem' }}>
                Your Name (optional)
              </label>
              <input type="text" value={name} onChange={e => setName(e.target.value)}
                placeholder="e.g. John Doe"
                style={{ width: '100%', height: 44, borderRadius: 8, border: '1px solid #e2e8f0', padding: '0 14px', fontFamily: '"Outfit", sans-serif', fontSize: '0.95rem', outline: 'none', boxSizing: 'border-box' }} />
            </div>

            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', fontFamily: '"Outfit", sans-serif', fontWeight: 600, color: '#374151', marginBottom: 6, fontSize: '0.9rem' }}>
                Password <span style={{ color: '#ef4444' }}>*</span>
              </label>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)}
                placeholder="Min 6 characters" required minLength={6}
                style={{ width: '100%', height: 44, borderRadius: 8, border: '1px solid #e2e8f0', padding: '0 14px', fontFamily: '"Outfit", sans-serif', fontSize: '0.95rem', outline: 'none', boxSizing: 'border-box' }} />
            </div>

            <div style={{ marginBottom: 24 }}>
              <label style={{ display: 'block', fontFamily: '"Outfit", sans-serif', fontWeight: 600, color: '#374151', marginBottom: 6, fontSize: '0.9rem' }}>
                Confirm Password <span style={{ color: '#ef4444' }}>*</span>
              </label>
              <input type="password" value={confirm} onChange={e => setConfirm(e.target.value)}
                placeholder="Re-enter password" required
                style={{ width: '100%', height: 44, borderRadius: 8, border: '1px solid #e2e8f0', padding: '0 14px', fontFamily: '"Outfit", sans-serif', fontSize: '0.95rem', outline: 'none', boxSizing: 'border-box' }} />
            </div>

            <button type="submit" disabled={submitting}
              style={{ width: '100%', height: 44, background: '#0f172a', color: 'white', border: 'none', borderRadius: 8, fontFamily: '"Outfit", sans-serif', fontWeight: 600, fontSize: '0.95rem', cursor: submitting ? 'not-allowed' : 'pointer', opacity: submitting ? 0.7 : 1 }}>
              {submitting ? 'Joining...' : 'Join Class & Create Account'}
            </button>
          </form>

          <p style={{ textAlign: 'center', marginTop: 20, fontFamily: '"Outfit", sans-serif', color: '#64748b', fontSize: '0.85rem' }}>
            Already have an account? <Link to="/login" style={{ color: '#f97316', fontWeight: 600 }}>Sign In</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
