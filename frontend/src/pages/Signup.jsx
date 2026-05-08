import { SignUp, useAuth as useClerkAuth } from '@clerk/clerk-react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';

export default function Signup() {
  const { isSignedIn } = useClerkAuth();
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="auth-page">
        <div style={{ zIndex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <div className="spinner-modern" style={{ width: '40px', height: '40px', border: '3px solid rgba(255,255,255,0.3)', borderTopColor: 'white', borderRadius: '50%', animation: 'spin 1s linear infinite' }}></div>
          <p style={{ color: 'white', marginTop: '1rem', fontFamily: '"Outfit", sans-serif' }}>Setting up account...</p>
        </div>
      </div>
    );
  }

  if (isSignedIn && user) {
    return <Navigate to={user.role === 'FACULTY' ? '/faculty/dashboard' : '/student/dashboard'} />;
  }

  if (isSignedIn && !user) {
    return (
      <div className="auth-page">
        <div style={{ zIndex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', background: 'rgba(255,255,255,0.95)', padding: '40px', borderRadius: '20px', backdropFilter: 'blur(10px)' }}>
          <h2 style={{ fontFamily: '"Outfit", sans-serif', color: '#0f172a' }}>Connection Error</h2>
          <p style={{ fontFamily: '"Outfit", sans-serif', color: '#64748b' }}>We could not sync your account with the database.</p>
          <button 
            onClick={() => { localStorage.removeItem('token'); window.location.href='/'; }}
            style={{ marginTop: '20px', padding: '10px 20px', backgroundColor: '#0f172a', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer' }}>
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-page">
      <div style={{ zIndex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <SignUp 
          routing="path"
          path="/sign-up"
          signInUrl="/login"
          appearance={{
            variables: {
              colorPrimary: '#f97316', 
              colorText: '#111827',
              fontFamily: '"Outfit", sans-serif',
            },
            elements: {
              card: {
                boxShadow: '0 10px 40px -10px rgba(0, 0, 0, 0.08)',
                borderRadius: '20px',
                padding: '40px',
                border: '1px solid #e5e7eb',
                background: 'rgba(255, 255, 255, 0.95)',
                backdropFilter: 'blur(10px)'
              },
              formButtonPrimary: {
                backgroundColor: '#0f172a',
                color: 'white',
                height: '44px',
                fontSize: '15px',
                fontWeight: '600',
                transition: 'all 0.2s ease',
                '&:hover': {
                  backgroundColor: '#1e293b',
                  transform: 'translateY(-1px)'
                }
              },
              formFieldInput: {
                height: '44px',
                borderRadius: '8px',
                borderColor: '#e2e8f0',
                '&:focus': {
                  borderColor: '#f97316',
                  boxShadow: '0 0 0 2px rgba(249, 115, 22, 0.1)'
                }
              },
              socialButtonsBlockButton: {
                height: '44px',
                borderRadius: '8px',
                border: '1px solid #e2e8f0',
                '&:hover': {
                  backgroundColor: '#f8fafc'
                }
              },
              headerTitle: {
                fontSize: '1.75rem',
                fontWeight: '700',
                color: '#0f172a'
              },
              headerSubtitle: {
                color: '#64748b',
                fontSize: '0.95rem'
              },
              dividerLine: {
                background: '#e2e8f0'
              },
              dividerText: {
                color: '#94a3b8'
              }
            }
          }}
        />
      </div>
    </div>
  );
}
