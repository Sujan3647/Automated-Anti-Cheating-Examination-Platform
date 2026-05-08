import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { facultyAPI } from '../api';
import { HiOutlinePlus, HiOutlineTrash, HiOutlineEye, HiOutlineLightningBolt, HiOutlineX } from 'react-icons/hi';

export default function FacultyExams() {
  const [exams, setExams]       = useState([]);
  const [loading, setLoading]   = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm]         = useState({ title: '', description: '', durationMinutes: 60, accessCode: '' });
  const [saving, setSaving]     = useState(false);
  const [error, setError]       = useState('');
  const navigate = useNavigate();

  const loadExams = async () => {
    try {
      const res = await facultyAPI.getExams();
      setExams(res.data.data || []);
    } catch {
      // silent — keep existing list
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadExams(); }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await facultyAPI.createExam({
        ...form,
        durationMinutes: Number(form.durationMinutes) || 60,
      });
      setShowModal(false);
      setForm({ title: '', description: '', durationMinutes: 60, accessCode: '' });
      await loadExams();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create exam. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this exam and all its questions?')) return;
    try {
      await facultyAPI.deleteExam(id);
      setExams(prev => prev.filter(e => e.id !== id));
    } catch {
      alert('Failed to delete exam.');
    }
  };

  const handleToggle = async (id) => {
    try {
      const res = await facultyAPI.toggleExam(id);
      const updated = res.data.data;
      setExams(prev => prev.map(e => e.id === id ? { ...e, active: updated.active } : e));
    } catch {
      alert('Failed to toggle exam status.');
    }
  };

  const closeModal = () => {
    setShowModal(false);
    setError('');
    setForm({ title: '', description: '', durationMinutes: 60, accessCode: '' });
  };

  if (loading) return (
    <Layout>
      <div className="loading-spinner"><div className="spinner"></div></div>
    </Layout>
  );

  return (
    <Layout>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 className="page-title">My Exams</h1>
          <p className="page-subtitle">Create and manage your examinations</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          <HiOutlinePlus /> Create Exam
        </button>
      </div>

      {exams.length > 0 ? (
        <div className="card" style={{ padding: 0 }}>
          <table>
            <thead>
              <tr>
                <th>Title</th>
                <th>Duration</th>
                <th>Marks</th>
                <th>Access Code</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {exams.map(exam => (
                <tr key={exam.id}>
                  <td style={{ fontWeight: 600 }}>{exam.title}</td>
                  <td>{exam.durationMinutes} min</td>
                  <td>{exam.totalMarks}</td>
                  <td>
                    <code style={{ fontFamily: 'JetBrains Mono', color: 'var(--accent)', fontSize: '0.85rem' }}>
                      {exam.accessCode}
                    </code>
                  </td>
                  <td>
                    <span className={`badge ${exam.active ? 'badge-active' : 'badge-inactive'}`}>
                      {exam.active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button className="btn btn-secondary btn-sm"
                        onClick={() => navigate(`/faculty/exams/${exam.id}`)}>
                        <HiOutlineEye /> Manage
                      </button>
                      <button className="btn btn-secondary btn-sm"
                        onClick={() => handleToggle(exam.id)}
                        title={exam.active ? 'Deactivate' : 'Activate'}>
                        <HiOutlineLightningBolt />
                      </button>
                      <button className="btn btn-danger btn-sm"
                        onClick={() => handleDelete(exam.id)}>
                        <HiOutlineTrash />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="card">
          <div className="empty-state">
            <div className="empty-icon">📋</div>
            <div className="empty-title">No exams yet</div>
            <div className="empty-text">Click "Create Exam" to build your first exam</div>
            <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={() => setShowModal(true)}>
              <HiOutlinePlus /> Create Exam
            </button>
          </div>
        </div>
      )}

      {/* Create Exam Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
              <h2 className="modal-title" style={{ margin: 0 }}>Create New Exam</h2>
              <button className="btn btn-icon btn-secondary" onClick={closeModal}><HiOutlineX /></button>
            </div>

            {error && (
              <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8,
                padding: '10px 14px', color: '#dc2626', marginBottom: 16, fontSize: '0.9rem' }}>
                {error}
              </div>
            )}

            <form onSubmit={handleCreate}>
              <div className="form-group">
                <label className="form-label">Exam Title *</label>
                <input className="form-input" placeholder="e.g. Data Structures Mid-Term"
                  value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} required />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" placeholder="Brief description of the exam"
                  value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Duration (minutes) *</label>
                  <input type="number" className="form-input" min="1"
                    value={form.durationMinutes}
                    onChange={e => setForm(p => ({ ...p, durationMinutes: e.target.value === '' ? '' : parseInt(e.target.value) }))}
                    required />
                </div>
                <div className="form-group">
                  <label className="form-label">Access Code (optional)</label>
                  <input className="form-input" placeholder="Auto-generated if empty"
                    value={form.accessCode} onChange={e => setForm(p => ({ ...p, accessCode: e.target.value }))} />
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={closeModal}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Creating...' : 'Create Exam'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </Layout>
  );
}
