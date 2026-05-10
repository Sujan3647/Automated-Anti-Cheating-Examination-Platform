import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { facultyAPI } from '../api';
import {
  HiOutlineDocumentText, HiOutlineLightningBolt,
  HiOutlineUsers, HiOutlineAcademicCap, HiOutlinePlus
} from 'react-icons/hi';

export default function FacultyDashboard() {
  const [data, setData]       = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const fetchDashboard = () => {
      facultyAPI.getDashboard()
        .then(res => { setData(res.data.data); setLoading(false); })
        .catch(() => { setError('Failed to load dashboard.'); setLoading(false); });
    };
    fetchDashboard();
    const interval = setInterval(fetchDashboard, 5000);
    return () => clearInterval(interval);
  }, []);

  if (loading) return <Layout><div className="loading-spinner"><div className="spinner"></div></div></Layout>;

  if (error) return (
    <Layout>
      <div className="card" style={{ textAlign: 'center', padding: 40 }}>
        <div style={{ fontSize: '2rem', marginBottom: 12 }}>⚠️</div>
        <p style={{ color: 'var(--text-secondary)' }}>{error}</p>
        <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={() => window.location.reload()}>
          Retry
        </button>
      </div>
    </Layout>
  );

  return (
    <Layout>
      <div className="page-header">
        <h1 className="page-title">Faculty Dashboard</h1>
        <p className="page-subtitle">Overview of your examination system</p>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon blue"><HiOutlineDocumentText /></div>
          <div>
            <div className="stat-value">{data?.totalExams || 0}</div>
            <div className="stat-label">Total Exams</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon green"><HiOutlineLightningBolt /></div>
          <div>
            <div className="stat-value">{data?.activeExams || 0}</div>
            <div className="stat-label">Active Exams</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon orange"><HiOutlineUsers /></div>
          <div>
            <div className="stat-value">{data?.totalStudents || 0}</div>
            <div className="stat-label">Students Joined</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon yellow"><HiOutlineAcademicCap /></div>
          <div>
            <div className="stat-value">{data?.totalAttempts || 0}</div>
            <div className="stat-label">Total Attempts</div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 className="card-title">Recent Exams</h2>
          <button className="btn btn-primary btn-sm" onClick={() => navigate('/faculty/exams')}>
            <HiOutlinePlus /> New Exam
          </button>
        </div>
        {data?.recentExams?.length > 0 ? (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Duration</th>
                  <th>Total Marks</th>
                  <th>Status</th>
                  <th>Created</th>
                </tr>
              </thead>
              <tbody>
                {data.recentExams.map(exam => (
                  <tr key={exam.id} style={{ cursor: 'pointer' }}
                    onClick={() => navigate(`/faculty/exams/${exam.id}`)}>
                    <td style={{ fontWeight: 600 }}>{exam.title}</td>
                    <td>{exam.durationMinutes} min</td>
                    <td>{exam.totalMarks}</td>
                    <td>
                      <span className={`badge ${exam.active ? 'badge-active' : 'badge-inactive'}`}>
                        {exam.active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                      {exam.createdAt ? new Date(exam.createdAt).toLocaleDateString() : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-state">
            <div className="empty-icon">📝</div>
            <div className="empty-title">No exams yet</div>
            <div className="empty-text">Create your first exam to get started</div>
            <button className="btn btn-primary" style={{ marginTop: 16 }}
              onClick={() => navigate('/faculty/exams')}>
              <HiOutlinePlus /> Create Exam
            </button>
          </div>
        )}
      </div>
    </Layout>
  );
}
