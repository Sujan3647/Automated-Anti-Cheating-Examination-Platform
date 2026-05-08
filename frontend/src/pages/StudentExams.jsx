import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { studentAPI } from '../api';

export default function StudentExams() {
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    studentAPI.getExams().then(res => { setExams(res.data.data || []); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  if (loading) return <Layout><div className="loading-spinner"><div className="spinner"></div></div></Layout>;

  return (
    <Layout>
      <div className="page-header">
        <h1 className="page-title">Available Exams</h1>
        <p className="page-subtitle">Active examinations you can take</p>
      </div>
      {exams.length > 0 ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: 20 }}>
          {exams.map(exam => (
            <div key={exam.id} className="card">
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: 8 }}>{exam.title}</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: 16 }}>{exam.description || 'No description'}</p>
              <div style={{ display: 'flex', gap: 16, marginBottom: 16, fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                <span>⏱ {exam.durationMinutes} min</span>
                <span>📊 {exam.totalMarks} marks</span>
                <span>👨‍🏫 {exam.facultyName}</span>
              </div>
              <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }}
                onClick={() => navigate(`/student/exam/${exam.id}`)}>Start Exam</button>
            </div>
          ))}
        </div>
      ) : (
        <div className="card"><div className="empty-state"><div className="empty-icon">📋</div><div className="empty-title">No exams available</div><div className="empty-text">Check back later for active exams</div></div></div>
      )}
    </Layout>
  );
}
