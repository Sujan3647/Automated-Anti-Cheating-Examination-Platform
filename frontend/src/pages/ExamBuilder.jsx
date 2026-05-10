import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { facultyAPI } from '../api';
import { HiOutlinePlus, HiOutlineTrash, HiOutlineArrowLeft } from 'react-icons/hi';

export default function ExamBuilder() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [exam, setExam] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [attempts, setAttempts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [tab, setTab] = useState('questions');
  const [qForm, setQForm] = useState({ type: 'MCQ', questionText: '', optionA: '', optionB: '', optionC: '', optionD: '', correctAnswer: '', marks: 1 });
  const [saving, setSaving] = useState(false);

  const load = () => {
    Promise.all([facultyAPI.getExam(id), facultyAPI.getExamAttempts(id).catch(() => ({ data: { data: [] } }))])
      .then(([examRes, attRes]) => {
        const d = examRes.data.data;
        setExam(d);
        setQuestions(d.questions || []);
        setAttempts(attRes.data.data || []);
        setLoading(false);
      }).catch(() => setLoading(false));
  };

  useEffect(() => { 
    load(); 
    const interval = setInterval(load, 3000);
    return () => clearInterval(interval);
  }, [id]);

  const addQuestion = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await facultyAPI.addQuestion(id, qForm);
      setShowAdd(false);
      setQForm({ type: 'MCQ', questionText: '', optionA: '', optionB: '', optionC: '', optionD: '', correctAnswer: '', marks: 1 });
      load();
    } catch (err) { alert(err.response?.data?.message || 'Error'); }
    finally { setSaving(false); }
  };

  const deleteQuestion = async (qId) => {
    if (!confirm('Delete this question?')) return;
    try { await facultyAPI.deleteQuestion(qId); load(); } catch { alert('Error'); }
  };

  if (loading) return <Layout><div className="loading-spinner"><div className="spinner"></div></div></Layout>;

  return (
    <Layout>
      <div className="page-header">
        <button className="btn btn-secondary btn-sm" onClick={() => navigate('/faculty/exams')} style={{ marginBottom: 16 }}>
          <HiOutlineArrowLeft /> Back to Exams
        </button>
        <h1 className="page-title">{exam?.title}</h1>
        <p className="page-subtitle">{exam?.description || 'No description'} · {exam?.durationMinutes} min · Total Marks: {exam?.totalMarks}</p>
      </div>

      <div style={{ display: 'flex', gap: 8, marginBottom: 24 }}>
        <button className={`btn ${tab === 'questions' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setTab('questions')}>Questions ({questions.length})</button>
        <button className={`btn ${tab === 'attempts' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setTab('attempts')}>Attempts ({attempts.length})</button>
      </div>

      {tab === 'questions' && (
        <>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 16 }}>
            <button className="btn btn-primary" onClick={() => setShowAdd(true)}><HiOutlinePlus /> Add Question</button>
          </div>
          {questions.map((q, i) => (
            <div key={q.id} className="card" style={{ marginBottom: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 8 }}>
                    <span className="badge badge-completed">{q.type}</span>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{q.marks} mark{q.marks > 1 ? 's' : ''}</span>
                  </div>
                  <p style={{ fontWeight: 500, marginBottom: 12 }}>Q{i + 1}. {q.questionText}</p>
                  {q.type === 'MCQ' && (
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                      {['A', 'B', 'C', 'D'].map(opt => (
                        <div key={opt} style={{ padding: '8px 12px', borderRadius: 8, background: q.correctAnswer === opt ? 'rgba(0,255,136,0.1)' : 'var(--bg-input)', border: `1px solid ${q.correctAnswer === opt ? 'var(--accent-green)' : 'var(--border)'}`, fontSize: '0.85rem' }}>
                          <strong>{opt}.</strong> {q[`option${opt}`]}
                        </div>
                      ))}
                    </div>
                  )}
                  {q.type === 'TRUE_FALSE' && <p style={{ color: 'var(--accent-green)', fontSize: '0.85rem' }}>Answer: {q.correctAnswer}</p>}
                  {q.type === 'SHORT_ANSWER' && <p style={{ color: 'var(--accent-green)', fontSize: '0.85rem' }}>Answer: {q.correctAnswer}</p>}
                </div>
                <button className="btn btn-danger btn-sm" onClick={() => deleteQuestion(q.id)}><HiOutlineTrash /></button>
              </div>
            </div>
          ))}
          {questions.length === 0 && <div className="card"><div className="empty-state"><div className="empty-icon">❓</div><div className="empty-title">No questions yet</div><div className="empty-text">Add questions to this exam</div></div></div>}
        </>
      )}

      {tab === 'attempts' && (
        <div className="card" style={{ padding: 0 }}>
          {attempts.length > 0 ? (
            <table>
              <thead><tr><th>Student</th><th>Email</th><th>Score</th><th>Status</th><th>Warnings</th><th>Time</th></tr></thead>
              <tbody>
                {attempts.map(a => (
                  <tr key={a.id}>
                    <td style={{ fontWeight: 600 }}>{a.studentName}</td>
                    <td style={{ color: 'var(--text-muted)' }}>{a.studentEmail}</td>
                    <td><span style={{ fontFamily: 'JetBrains Mono' }}>{a.score ?? '-'}/{a.totalMarks}</span></td>
                    <td><span className={`badge badge-${a.status.toLowerCase().replace('_', '-')}`}>{a.status}</span></td>
                    <td style={{ color: a.warningsCount > 0 ? 'var(--accent-yellow)' : 'var(--text-muted)' }}>{a.warningsCount}</td>
                    <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{a.startTime ? new Date(a.startTime).toLocaleString() : '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : <div className="empty-state" style={{ padding: 40 }}><div className="empty-icon">📊</div><div className="empty-title">No attempts yet</div></div>}
        </div>
      )}

      {showAdd && (
        <div className="modal-overlay" onClick={() => setShowAdd(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2 className="modal-title">Add Question</h2>
            <form onSubmit={addQuestion}>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Question Type</label>
                  <select className="form-select" value={qForm.type} onChange={e => setQForm(p => ({ ...p, type: e.target.value }))}>
                    <option value="MCQ">Multiple Choice (MCQ)</option>
                    <option value="TRUE_FALSE">True / False</option>
                    <option value="SHORT_ANSWER">Short Answer</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Marks</label>
                  <input type="number" className="form-input" min="1" value={qForm.marks} onChange={e => setQForm(p => ({ ...p, marks: e.target.value === '' ? '' : parseInt(e.target.value) }))} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Question Text *</label>
                <textarea className="form-textarea" value={qForm.questionText} onChange={e => setQForm(p => ({ ...p, questionText: e.target.value }))} required />
              </div>
              {qForm.type === 'MCQ' && (
                <>
                  <div className="form-row">
                    <div className="form-group"><label className="form-label">Option A</label><input className="form-input" value={qForm.optionA} onChange={e => setQForm(p => ({ ...p, optionA: e.target.value }))} required /></div>
                    <div className="form-group"><label className="form-label">Option B</label><input className="form-input" value={qForm.optionB} onChange={e => setQForm(p => ({ ...p, optionB: e.target.value }))} required /></div>
                  </div>
                  <div className="form-row">
                    <div className="form-group"><label className="form-label">Option C</label><input className="form-input" value={qForm.optionC} onChange={e => setQForm(p => ({ ...p, optionC: e.target.value }))} required /></div>
                    <div className="form-group"><label className="form-label">Option D</label><input className="form-input" value={qForm.optionD} onChange={e => setQForm(p => ({ ...p, optionD: e.target.value }))} required /></div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Correct Answer *</label>
                    <select className="form-select" value={qForm.correctAnswer} onChange={e => setQForm(p => ({ ...p, correctAnswer: e.target.value }))} required>
                      <option value="">Select correct option</option>
                      <option value="A">A</option><option value="B">B</option><option value="C">C</option><option value="D">D</option>
                    </select>
                  </div>
                </>
              )}
              {qForm.type === 'TRUE_FALSE' && (
                <div className="form-group">
                  <label className="form-label">Correct Answer *</label>
                  <select className="form-select" value={qForm.correctAnswer} onChange={e => setQForm(p => ({ ...p, correctAnswer: e.target.value }))} required>
                    <option value="">Select</option><option value="TRUE">True</option><option value="FALSE">False</option>
                  </select>
                </div>
              )}
              {qForm.type === 'SHORT_ANSWER' && (
                <div className="form-group">
                  <label className="form-label">Correct Answer (keyword) *</label>
                  <input className="form-input" value={qForm.correctAnswer} onChange={e => setQForm(p => ({ ...p, correctAnswer: e.target.value }))} required />
                </div>
              )}
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowAdd(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Adding...' : 'Add Question'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </Layout>
  );
}
