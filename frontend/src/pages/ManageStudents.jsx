import { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import { facultyAPI } from '../api';
import { HiOutlineClipboardCopy, HiOutlineCheck, HiOutlineRefresh, HiOutlineUsers, HiOutlineLink, HiOutlineLockClosed, HiOutlineLockOpen } from 'react-icons/hi';

export default function ManageStudents() {
  const [students, setStudents]     = useState([]);
  const [classLink, setClassLink]   = useState(null);
  const [loading, setLoading]       = useState(true);
  const [copied, setCopied]         = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [toggling, setToggling]     = useState(false);

  useEffect(() => {
    Promise.all([
      facultyAPI.getStudents(),
      facultyAPI.getClassJoinCode(),
    ]).then(([studRes, codeRes]) => {
      setStudents(studRes.data.data || []);
      setClassLink(codeRes.data.data);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  const copyLink = () => {
    navigator.clipboard.writeText(classLink.link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const regenerate = async () => {
    if (!confirm('This will invalidate the current link. Students who haven\'t joined yet will need the new link. Continue?')) return;
    setRegenerating(true);
    try {
      const res = await facultyAPI.regenerateClassJoinCode();
      setClassLink(prev => ({ ...prev, ...res.data.data }));
    } catch (e) { /* silent */ }
    setRegenerating(false);
  };

  const toggleJoin = async () => {
    setToggling(true);
    try {
      const res = await facultyAPI.toggleClassJoinCode();
      setClassLink(prev => ({ ...prev, joinEnabled: res.data.data.joinEnabled }));
    } catch (e) { /* silent */ }
    setToggling(false);
  };

  if (loading) return <Layout><div className="loading-spinner"><div className="spinner"></div></div></Layout>;

  const joined = students.filter(s => s.inviteAccepted).length;
  const isEnabled = classLink?.joinEnabled !== false; // default true

  return (
    <Layout>
      <div className="page-header">
        <h1 className="page-title">Manage Students</h1>
        <p className="page-subtitle">Share the class link — students self-register with their own ID and password</p>
      </div>

      {/* ── Class Join Link Card ── */}
      <div className="card" style={{
        marginBottom: 24,
        border: `2px solid ${isEnabled ? '#f97316' : '#94a3b8'}`,
        background: isEnabled
          ? 'linear-gradient(135deg, #fff7ed 0%, #fff 100%)'
          : 'linear-gradient(135deg, #f8fafc 0%, #fff 100%)',
        transition: 'all 0.3s'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
          <div style={{ background: isEnabled ? '#f97316' : '#94a3b8', borderRadius: 10, padding: 10, display: 'flex', transition: 'background 0.3s' }}>
            <HiOutlineLink style={{ color: 'white', fontSize: '1.4rem' }} />
          </div>
          <div>
            <h2 style={{ margin: 0, fontFamily: '"Outfit", sans-serif', fontSize: '1.1rem', color: '#0f172a', display: 'flex', alignItems: 'center', gap: 8 }}>
              Class Join Link
              <span style={{
                fontSize: '0.7rem', fontWeight: 700, padding: '2px 8px', borderRadius: 20,
                background: isEnabled ? '#dcfce7' : '#fee2e2',
                color: isEnabled ? '#16a34a' : '#dc2626',
                letterSpacing: '0.05em'
              }}>
                {isEnabled ? '● OPEN' : '● CLOSED'}
              </span>
            </h2>
            <p style={{ margin: 0, color: '#64748b', fontSize: '0.85rem', fontFamily: '"Outfit", sans-serif' }}>
              {isEnabled
                ? 'Students can join using this link'
                : 'New students cannot join — link is disabled'}
            </p>
          </div>
          <div style={{ marginLeft: 'auto', textAlign: 'right' }}>
            <div style={{ fontSize: '2rem', fontWeight: 800, color: isEnabled ? '#f97316' : '#94a3b8', fontFamily: '"Outfit", sans-serif', lineHeight: 1, transition: 'color 0.3s' }}>
              {classLink?.studentCount ?? students.length}
            </div>
            <div style={{ fontSize: '0.75rem', color: '#64748b', fontFamily: '"Outfit", sans-serif' }}>students joined</div>
          </div>
        </div>

        {/* Link display */}
        <div style={{
          background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 10,
          padding: '12px 16px', display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12,
          opacity: isEnabled ? 1 : 0.5
        }}>
          <HiOutlineLink style={{ color: '#94a3b8', flexShrink: 0 }} />
          <span style={{ fontFamily: 'monospace', fontSize: '0.85rem', color: '#334155', wordBreak: 'break-all', flex: 1 }}>
            {classLink?.link || '—'}
          </span>
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          {/* Copy */}
          <button className="btn btn-primary" onClick={copyLink}
            disabled={!isEnabled}
            style={{ flex: 1, justifyContent: 'center', opacity: isEnabled ? 1 : 0.5 }}>
            {copied ? <><HiOutlineCheck /> Copied!</> : <><HiOutlineClipboardCopy /> Copy Link</>}
          </button>

          {/* Enable / Disable toggle */}
          <button
            onClick={toggleJoin}
            disabled={toggling}
            title={isEnabled ? 'Stop accepting new students' : 'Allow new students to join'}
            style={{
              display: 'flex', alignItems: 'center', gap: 6,
              padding: '0 16px', height: 40, borderRadius: 8, border: 'none',
              cursor: toggling ? 'not-allowed' : 'pointer',
              fontFamily: '"Outfit", sans-serif', fontWeight: 600, fontSize: '0.85rem',
              background: isEnabled ? '#fee2e2' : '#dcfce7',
              color: isEnabled ? '#dc2626' : '#16a34a',
              transition: 'all 0.2s',
              whiteSpace: 'nowrap'
            }}>
            {isEnabled
              ? <><HiOutlineLockClosed /> {toggling ? '...' : 'Close Link'}</>
              : <><HiOutlineLockOpen />  {toggling ? '...' : 'Open Link'}</>}
          </button>

          {/* Regenerate */}
          <button className="btn btn-secondary" onClick={regenerate} disabled={regenerating}
            title="Generate a new link (invalidates old one)">
            <HiOutlineRefresh style={{ animation: regenerating ? 'spin 1s linear infinite' : 'none' }} />
            {regenerating ? '...' : 'New Link'}
          </button>
        </div>

        <p style={{ marginTop: 12, fontSize: '0.78rem', color: '#94a3b8', fontFamily: '"Outfit", sans-serif' }}>
          {isEnabled
            ? '💡 Students open this link, enter their Student ID + create a password, and they\'re in.'
            : '🔒 The link is closed. Click "Open Link" to allow new students to join again.'}
        </p>
      </div>

      {/* ── Students Table ── */}
      <div className="card">
        <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 className="card-title" style={{ display: 'flex', alignItems: 'center' }}>
            <HiOutlineUsers style={{ marginRight: 8 }} />
            Students ({students.length})
            {joined > 0 && <span style={{ marginLeft: 8, fontSize: '0.8rem', color: '#22c55e', fontWeight: 500 }}>• {joined} active</span>}
          </h2>
          <button 
            className="btn btn-danger btn-sm"
            style={{ borderRadius: 6, fontSize: '0.75rem', padding: '4px 12px' }}
            onClick={async () => {
              if (confirm('Are you sure you want to REMOVE ALL students from your class? This will delete their accounts and progress.')) {
                try {
                  await facultyAPI.clearStudents();
                  setStudents([]);
                  setClassLink(prev => ({ ...prev, studentCount: 0 }));
                } catch (e) { alert(e.response?.data?.message || 'Error clearing students'); }
              }
            }}
          >
            Clear All Students
          </button>
        </div>

        {students.length > 0 ? (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Name</th>
                  <th>Student ID</th>
                  <th>Department</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {students.map((s, i) => (
                  <tr key={s.id}>
                    <td style={{ color: '#94a3b8', fontSize: '0.85rem' }}>{i + 1}</td>
                    <td style={{ fontWeight: 600 }}>{s.name}</td>
                    <td style={{ fontFamily: 'monospace', fontSize: '0.9rem' }}>{s.enrollmentNo || '—'}</td>
                    <td>{s.department || '—'}</td>
                    <td>
                      <span className={`badge ${s.inviteAccepted ? 'badge-active' : 'badge-in-progress'}`}>
                        {s.inviteAccepted ? '✓ Active' : 'Pending'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-state">
            <div className="empty-icon">👥</div>
            <div className="empty-title">No students yet</div>
            <div className="empty-text">Share the class link above — students will appear here once they join</div>
          </div>
        )}
      </div>
    </Layout>
  );
}
