import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import { authAPI } from '../api';

export default function JoinInvite() {
  const { token } = useParams();
  const [inviteData, setInviteData] = useState(null);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const { acceptInvite } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    authAPI.getInviteDetails(token)
      .then(res => {
        setInviteData(res.data.data);
        setLoading(false);
      })
      .catch(err => {
        setError(err.response?.data?.message || 'Invalid or expired invite link');
        setLoading(false);
      });
  }, [token]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setSubmitting(true);
    try {
      await acceptInvite(token, password);
      navigate('/student/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to set up account');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        {loading ? (
          <div className="invite-loading">
            <div className="spinner-modern" />
            <p>Verifying invite link...</p>
          </div>
        ) : error && !inviteData ? (
          <div className="invite-error-state">
            <div className="invite-error-icon">❌</div>
            <h2>Invalid Invite</h2>
            <p>{error}</p>
            <Link to="/login" className="btn-modern-secondary" style={{ display: 'inline-block', marginTop: '20px' }}>
              Go to Login
            </Link>
          </div>
        ) : inviteData && (
          <>
            <h1 className="auth-title" style={{ marginTop: '24px' }}>Welcome to ExamGuard!</h1>
            <p className="auth-description">
              You've been invited to join as a student. Set your password to get started.
            </p>

            {/* Student Info Card */}
            <div className="invite-info-card">
              <div className="invite-info-row">
                <span className="invite-info-label">Name</span>
                <span className="invite-info-value">{inviteData.name}</span>
              </div>
              <div className="invite-info-row">
                <span className="invite-info-label">Email</span>
                <span className="invite-info-value">{inviteData.email}</span>
              </div>
              {inviteData.department && (
                <div className="invite-info-row">
                  <span className="invite-info-label">Department</span>
                  <span className="invite-info-value">{inviteData.department}</span>
                </div>
              )}
              {inviteData.enrollmentNo && (
                <div className="invite-info-row">
                  <span className="invite-info-label">Enrollment</span>
                  <span className="invite-info-value">{inviteData.enrollmentNo}</span>
                </div>
              )}
            </div>

            {error && <div className="auth-error">{error}</div>}

            <form onSubmit={handleSubmit}>
              <div className="form-group-modern">
                <label className="form-label-modern" htmlFor="invite-password">Create Password</label>
                <div className="password-wrapper">
                  <input
                    id="invite-password"
                    type={showPassword ? 'text' : 'password'}
                    className="form-input-modern"
                    placeholder="Min 6 characters"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    required
                    minLength={6}
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowPassword(!showPassword)}
                    tabIndex={-1}
                  >
                    {showPassword ? (
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                    ) : (
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                    )}
                  </button>
                </div>
              </div>
              <div className="form-group-modern">
                <label className="form-label-modern" htmlFor="invite-confirm">Confirm Password</label>
                <input
                  id="invite-confirm"
                  type={showPassword ? 'text' : 'password'}
                  className="form-input-modern"
                  placeholder="Re-enter your password"
                  value={confirmPassword}
                  onChange={e => setConfirmPassword(e.target.value)}
                  required
                  minLength={6}
                />
              </div>
              <button
                id="invite-submit"
                type="submit"
                className="btn-modern-primary"
                disabled={submitting}
              >
                {submitting ? (
                  <><span className="btn-spinner" /> Setting up...</>
                ) : 'Set Password & Join'}
              </button>
            </form>

            <div className="auth-footer-modern">
              Already have an account? <Link to="/login">Sign In</Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
