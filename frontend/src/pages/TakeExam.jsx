import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { studentAPI } from '../api';

export default function TakeExam() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [examData, setExamData] = useState(null);
  const [answers, setAnswers] = useState({});
  const [currentQ, setCurrentQ] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [warning, setWarning] = useState(null);
  const [warningCount, setWarningCount] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const [result, setResult] = useState(null);
  const [terminated, setTerminated] = useState(false);
  const attemptIdRef = useRef(null);
  const answersRef = useRef({});
  const submittedRef = useRef(false);
  const terminatedRef = useRef(false);

  // Keep refs in sync with state
  useEffect(() => { answersRef.current = answers; }, [answers]);
  useEffect(() => { submittedRef.current = submitted; }, [submitted]);
  useEffect(() => { terminatedRef.current = terminated; }, [terminated]);

  // Start exam
  useEffect(() => {
    studentAPI.startExam(id).then(res => {
      const data = res.data.data;
      setExamData(data);
      attemptIdRef.current = data.attemptId;
      setTimeLeft(data.durationMinutes * 60);
      setLoading(false);
    }).catch(err => {
      setError(err.response?.data?.message || 'Failed to start exam');
      setLoading(false);
    });
  }, [id]);

  const handleSubmit = useCallback(async () => {
    if (submittedRef.current || terminatedRef.current) return;
    try {
      const res = await studentAPI.submitExam(attemptIdRef.current, answersRef.current);
      setResult(res.data.data);
      setSubmitted(true);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to submit');
    }
  }, []);

  // Timer — uses refs so it never needs to be recreated
  useEffect(() => {
    if (!examData || submitted || terminated) return;
    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          // Submit asynchronously outside the state setter
          setTimeout(() => handleSubmit(), 0);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [examData, submitted, terminated, handleSubmit]);

  // Anti-cheat: tab switch detection
  useEffect(() => {
    if (!examData || submitted || terminated) return;
    const handleVisibility = () => {
      if (document.hidden) reportWarning('Tab switch detected');
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [examData, submitted, terminated]);

  // Anti-cheat: block copy/paste/right-click
  useEffect(() => {
    if (!examData || submitted || terminated) return;
    const block = (e) => { e.preventDefault(); reportWarning('Copy/paste attempt blocked'); };
    const blockMenu = (e) => { e.preventDefault(); };
    document.addEventListener('copy', block);
    document.addEventListener('paste', block);
    document.addEventListener('cut', block);
    document.addEventListener('contextmenu', blockMenu);
    return () => {
      document.removeEventListener('copy', block);
      document.removeEventListener('paste', block);
      document.removeEventListener('cut', block);
      document.removeEventListener('contextmenu', blockMenu);
    };
  }, [examData, submitted, terminated]);

  const reportWarning = useCallback(async (reason) => {
    if (!attemptIdRef.current || submittedRef.current || terminatedRef.current) return;
    try {
      const res = await studentAPI.reportWarning(attemptIdRef.current, reason);
      const data = res.data.data;
      setWarningCount(data.warningsCount);
      setWarning({ reason, count: data.warningsCount });
      if (data.terminated) {
        setTerminated(true);
        setResult({ score: 0, totalMarks: examData?.totalMarks, status: 'TERMINATED' });
      }
      setTimeout(() => setWarning(null), 3000);
    } catch (e) { /* silent */ }
  }, [examData]);

  const formatTime = (s) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
  };

  if (loading) return <div className="exam-interface" style={{ alignItems: 'center', justifyContent: 'center' }}><div className="spinner"></div></div>;
  if (error) return <div className="exam-interface" style={{ alignItems: 'center', justifyContent: 'center' }}>
    <div className="card" style={{ maxWidth: 400, textAlign: 'center' }}>
      <div style={{ fontSize: '3rem', marginBottom: 16 }}>⚠️</div>
      <h2 style={{ marginBottom: 8 }}>{error}</h2>
      <button className="btn btn-primary" onClick={() => navigate('/student/exams')} style={{ marginTop: 16 }}>Back to Exams</button>
    </div>
  </div>;

  // Result screen
  if (submitted || terminated) {
    const pct = result?.totalMarks > 0 ? (result.score * 100 / result.totalMarks).toFixed(1) : 0;
    const passed = pct >= 40;
    return (
      <div className="exam-interface" style={{ alignItems: 'center', justifyContent: 'center' }}>
        <div className="card result-card" style={{ maxWidth: 500 }}>
          <div style={{ fontSize: '4rem', marginBottom: 16 }}>{terminated ? '🚫' : passed ? '🎉' : '📝'}</div>
          <h2>{terminated ? 'Exam Terminated' : 'Exam Completed!'}</h2>
          <p style={{ color: 'var(--text-secondary)', marginTop: 8 }}>{terminated ? 'Your exam was terminated due to multiple violations.' : examData.examTitle}</p>
          <div className={`result-score ${passed && !terminated ? 'result-pass' : 'result-fail'}`}>{result?.score}/{result?.totalMarks}</div>
          <p style={{ fontSize: '1.2rem', color: 'var(--text-secondary)' }}>{pct}%</p>
          {warningCount > 0 && <p style={{ color: 'var(--accent-yellow)', marginTop: 12 }}>⚠️ Warnings received: {warningCount}</p>}
          <button className="btn btn-primary" onClick={() => navigate('/student/results')} style={{ marginTop: 24 }}>View Results</button>
        </div>
      </div>
    );
  }

  const questions = examData?.questions || [];
  const q = questions[currentQ];

  return (
    <div className="exam-interface">
      {/* Warning overlay */}
      {warning && (
        <div className="warning-overlay" onClick={() => setWarning(null)}>
          <div className="warning-box">
            <div className="warning-icon">⚠️</div>
            <div className="warning-title">Warning #{warning.count}</div>
            <div className="warning-text">{warning.reason}</div>
            <p style={{ color: 'var(--accent-red)', fontWeight: 600 }}>{3 - warning.count} warnings remaining before termination</p>
            <button className="btn btn-danger" onClick={() => setWarning(null)} style={{ marginTop: 16 }}>I Understand</button>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="exam-header">
        <div>
          <div style={{ fontWeight: 700, fontSize: '1.1rem' }}>{examData.examTitle}</div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Question {currentQ + 1} of {questions.length}</div>
        </div>
        {warningCount > 0 && <div className="exam-warnings">⚠️ Warnings: {warningCount}/3</div>}
        <div className={`exam-timer ${timeLeft < 300 ? (timeLeft < 60 ? 'danger' : 'warning') : ''}`}>
          ⏱ {formatTime(timeLeft)}
        </div>
      </div>

      {/* Question body */}
      <div className="exam-body">
        {q && (
          <div className="exam-question">
            <div className="question-number">Question {currentQ + 1}</div>
            <div className="question-text">{q.questionText}</div>
            <div className="question-marks">{q.marks} mark{q.marks > 1 ? 's' : ''}</div>

            {q.type === 'MCQ' && (
              <div className="option-list">
                {['A', 'B', 'C', 'D'].map(opt => (
                  <div key={opt} className={`option-item ${answers[q.id] === opt ? 'selected' : ''}`}
                    onClick={() => setAnswers(prev => ({ ...prev, [q.id]: opt }))}>
                    <div className="option-radio"></div>
                    <span><strong>{opt}.</strong> {q[`option${opt}`]}</span>
                  </div>
                ))}
              </div>
            )}

            {q.type === 'TRUE_FALSE' && (
              <div className="tf-options">
                {['TRUE', 'FALSE'].map(opt => (
                  <div key={opt} className={`option-item ${answers[q.id] === opt ? 'selected' : ''}`}
                    onClick={() => setAnswers(prev => ({ ...prev, [q.id]: opt }))}>
                    <div className="option-radio"></div>
                    <span>{opt}</span>
                  </div>
                ))}
              </div>
            )}

            {q.type === 'SHORT_ANSWER' && (
              <input className="form-input" placeholder="Type your answer..."
                value={answers[q.id] || ''} onChange={e => setAnswers(prev => ({ ...prev, [q.id]: e.target.value }))} />
            )}
          </div>
        )}
      </div>

      {/* Footer with navigation */}
      <div className="exam-footer">
        <div className="question-nav">
          {questions.map((qu, i) => (
            <button key={i} className={`question-nav-btn ${i === currentQ ? 'current' : ''} ${answers[qu.id] ? 'answered' : ''}`}
              onClick={() => setCurrentQ(i)}>{i + 1}</button>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {currentQ > 0 && <button className="btn btn-secondary" onClick={() => setCurrentQ(currentQ - 1)}>Previous</button>}
          {currentQ < questions.length - 1 ? (
            <button className="btn btn-primary" onClick={() => setCurrentQ(currentQ + 1)}>Next</button>
          ) : (
            <button className="btn btn-success" onClick={() => { if (confirm('Submit your exam? This cannot be undone.')) handleSubmit(); }}>Submit Exam</button>
          )}
        </div>
      </div>
    </div>
  );
}
