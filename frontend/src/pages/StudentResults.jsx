import { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import { studentAPI } from '../api';

export default function StudentResults() {
  const [attempts, setAttempts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    studentAPI.getAttempts().then(res => { setAttempts(res.data.data || []); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  if (loading) return <Layout><div className="loading-spinner"><div className="spinner"></div></div></Layout>;

  return (
    <Layout>
      <div className="page-header">
        <h1 className="page-title">My Results</h1>
        <p className="page-subtitle">Your exam history and scores</p>
      </div>
      {attempts.length > 0 ? (
        <div className="card" style={{ padding: 0 }}>
          <table>
            <thead><tr><th>Exam</th><th>Score</th><th>Percentage</th><th>Status</th><th>Warnings</th><th>Date</th></tr></thead>
            <tbody>
              {attempts.map(a => {
                const pct = a.totalMarks > 0 ? ((a.score || 0) * 100 / a.totalMarks).toFixed(1) : 0;
                return (
                  <tr key={a.id}>
                    <td style={{ fontWeight: 600 }}>{a.examTitle}</td>
                    <td><span style={{ fontFamily: 'JetBrains Mono' }}>{a.score ?? '-'}/{a.totalMarks}</span></td>
                    <td><span style={{ fontFamily: 'JetBrains Mono', color: pct >= 50 ? 'var(--accent-green)' : 'var(--accent-red)' }}>{pct}%</span></td>
                    <td><span className={`badge badge-${a.status.toLowerCase().replace('_', '-')}`}>{a.status}</span></td>
                    <td style={{ color: a.warningsCount > 0 ? 'var(--accent-yellow)' : 'var(--text-muted)' }}>{a.warningsCount}</td>
                    <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{a.startTime ? new Date(a.startTime).toLocaleDateString() : '-'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="card"><div className="empty-state"><div className="empty-icon">📊</div><div className="empty-title">No results yet</div><div className="empty-text">Complete an exam to see your results here</div></div></div>
      )}
    </Layout>
  );
}
