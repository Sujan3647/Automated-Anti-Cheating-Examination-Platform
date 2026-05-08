import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { studentAPI } from '../api';
import { useAuth } from '../AuthContext';
import {
  HiOutlineClipboardCheck, HiOutlineTrendingUp,
  HiOutlineDocumentText, HiOutlineChartBar
} from 'react-icons/hi';

export default function StudentDashboard() {
  const [data, setData]       = useState(null);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    studentAPI.getDashboard()
      .then(res => { setData(res.data.data); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  if (loading) return <Layout><div className="loading-spinner"><div className="spinner"></div></div></Layout>;

  return (
    <Layout>
      <div className="page-header">
        <h1 className="page-title">Welcome, {user?.name || 'Student'} 👋</h1>
        <p className="page-subtitle">Your examination overview</p>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon blue"><HiOutlineDocumentText /></div>
          <div>
            <div className="stat-value">{data?.availableExams || 0}</div>
            <div className="stat-label">Available Exams</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon green"><HiOutlineClipboardCheck /></div>
          <div>
            <div className="stat-value">{data?.completedExams || 0}</div>
            <div className="stat-label">Completed</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon purple"><HiOutlineTrendingUp /></div>
          <div>
            <div className="stat-value">{data?.averageScore || '0.0'}%</div>
            <div className="stat-label">Average Score</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon yellow"><HiOutlineChartBar /></div>
          <div>
            <div className="stat-value">{data?.totalAttempts || 0}</div>
            <div className="stat-label">Total Attempts</div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 className="card-title">Recent Results</h2>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate('/student/exams')}>
            View Exams
          </button>
        </div>
        {data?.recentAttempts?.length > 0 ? (
          <table>
            <thead>
              <tr><th>Exam</th><th>Score</th><th>Status</th></tr>
            </thead>
            <tbody>
              {data.recentAttempts.map((a, i) => (
                <tr key={i}>
                  <td style={{ fontWeight: 600 }}>{a.examTitle}</td>
                  <td>
                    <span style={{ fontFamily: 'JetBrains Mono' }}>
                      {a.score ?? '-'}/{a.totalMarks}
                    </span>
                  </td>
                  <td>
                    <span className={`badge badge-${a.status.toLowerCase().replace('_', '-')}`}>
                      {a.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="empty-state">
            <div className="empty-icon">📝</div>
            <div className="empty-title">No exams taken yet</div>
            <div className="empty-text">Check available exams to get started</div>
            <button className="btn btn-primary" style={{ marginTop: 16 }}
              onClick={() => navigate('/student/exams')}>
              Browse Exams
            </button>
          </div>
        )}
      </div>
    </Layout>
  );
}
