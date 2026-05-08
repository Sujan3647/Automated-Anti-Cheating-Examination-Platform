import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { authAPI } from '../api';

export default function StudentLogin() {
  const navigate = useNavigate();
  const [studentId, setStudentId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      // Student login uses the /auth/login endpoint with synthetic email
      // The backend resolves studentId → email internally via enrollmentNo
      const res = await authAPI.studentLogin({ studentId: studentId.trim(), password });
      const data = res.data.data;
      localStorage.setItem('token', data.token);
      window.location.href = '/student/dashboard';
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid Student ID or password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <div style={{ fontSize: '2.5rem', marginBottom: 8 }}>🎓</div>
          <h1 className="auth-title">Student Login</h1>
          <p style={{ color: '#64748b', fontFamily: '"Outfit", sans-serif', fontSize: '0.95rem' }}>
            Sign in with your Student ID and password
          </p>
        </div>

        {error && <div className="auth-error" style={{ marginBottom: 16 }}>{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group-modern">
            <label className="form-label-modern" htmlFor="sid">Student ID</label>
            <input
              id="sid"
              type="text"
              className="form-input-modern"
              placeholder="Your enrollment / roll number"
              value={studentId}
              onChange={e => setStudentId(e.target.value)}
              required
              autoFocus
            />
          </div>

          <div className="form-group-modern">
            <label className="form-label-modern" htmlFor="spwd">Password</label>
            <div className="password-wrapper">
              <input
                id="spwd"
                type={showPassword ? 'text' : 'password'}
                className="form-input-modern"
                placeholder="Your password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
              />
              <button type="button" className="password-toggle" onClick={() => setShowPassword(!showPassword)} tabIndex={-1}>
                {showPassword
                  ? <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                  : <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                }
              </button>
            </div>
          </div>

          <button type="submit" className="btn-modern-primary" disabled={loading} style={{ width: '100%', marginTop: 8 }}>
            {loading ? <><span className="btn-spinner" /> Signing in...</> : 'Sign In'}
          </button>
        </form>

        <div className="auth-footer-modern" style={{ marginTop: 20, textAlign: 'center' }}>
          Faculty? <Link to="/login">Faculty Login</Link>
        </div>
      </div>
    </div>
  );
}
