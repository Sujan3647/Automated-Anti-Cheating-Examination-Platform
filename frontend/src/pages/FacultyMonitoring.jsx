import { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import { monitoringAPI } from '../api';

export default function FacultyMonitoring() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLogs = () => {
      monitoringAPI.getRecentLogs()
        .then(res => { setLogs(res.data.data || []); setLoading(false); })
        .catch(() => setLoading(false));
    };
    fetchLogs();
    const interval = setInterval(fetchLogs, 3000);
    return () => clearInterval(interval);
  }, []);

  const getTypeClass = (type) => {
    if (type?.includes('WARNING') || type?.includes('FLAGGED')) return 'warning';
    if (type?.includes('LOGIN')) return 'login';
    if (type?.includes('TERMINATED')) return 'error';
    return 'exam';
  };

  if (loading) return <Layout><div className="loading-spinner"><div className="spinner"></div></div></Layout>;

  return (
    <Layout>
      <div className="page-header">
        <h1 className="page-title">🔍 Security Monitoring</h1>
        <p className="page-subtitle">Real-time activity logs and security events</p>
      </div>
      <div className="card">
        <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 className="card-title">Activity Logs</h2>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{logs.length} events</span>
            <button 
              className="btn btn-danger btn-sm" 
              onClick={async () => {
                if(confirm('Clear all activity logs?')) {
                  try {
                    await monitoringAPI.clearLogs();
                    setLogs([]);
                  } catch(e) { alert('Error clearing logs'); }
                }
              }}
            >
              Clear Logs
            </button>
          </div>
        </div>
        {logs.length > 0 ? logs.map(log => (
          <div key={log.id} className="log-entry">
            <div className="log-time">{log.timestamp ? new Date(log.timestamp).toLocaleString() : '-'}</div>
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 4 }}>
                <span className={`log-type ${getTypeClass(log.eventType)}`}>{log.eventType}</span>
                <span style={{ fontSize: '0.85rem', fontWeight: 500 }}>{log.userName}</span>
              </div>
              <div className="log-details">{log.details}</div>
            </div>
          </div>
        )) : (
          <div className="empty-state"><div className="empty-icon">🔒</div><div className="empty-title">No activity yet</div><div className="empty-text">Activity logs will appear here as students interact</div></div>
        )}
      </div>
    </Layout>
  );
}
