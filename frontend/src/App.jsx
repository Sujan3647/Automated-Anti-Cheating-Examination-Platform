import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './AuthContext';
import Login from './pages/Login';
import Signup from './pages/Signup';
import JoinInvite from './pages/JoinInvite';
import JoinClass from './pages/JoinClass';
import FacultyDashboard from './pages/FacultyDashboard';
import ManageStudents from './pages/ManageStudents';
import FacultyExams from './pages/FacultyExams';
import ExamBuilder from './pages/ExamBuilder';
import FacultyMonitoring from './pages/FacultyMonitoring';
import StudentDashboard from './pages/StudentDashboard';
import StudentExams from './pages/StudentExams';
import TakeExam from './pages/TakeExam';
import StudentResults from './pages/StudentResults';
import './index.css';

function ProtectedRoute({ children, role }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="loading-spinner"><div className="spinner"></div></div>;
  if (!user) return <Navigate to="/login" />;
  if (role && user.role !== role) return <Navigate to={user.role === 'FACULTY' ? '/faculty/dashboard' : '/student/dashboard'} />;
  return children;
}

function AppRoutes() {
  const { user } = useAuth();
  return (
    <Routes>
      <Route path="/login/*" element={user ? <Navigate to={user.role === 'FACULTY' ? '/faculty/dashboard' : '/student/dashboard'} /> : <Login />} />
      <Route path="/sign-up/*" element={user ? <Navigate to={user.role === 'FACULTY' ? '/faculty/dashboard' : '/student/dashboard'} /> : <Signup />} />
      <Route path="/join/:token" element={user ? <Navigate to={user.role === 'FACULTY' ? '/faculty/dashboard' : '/student/dashboard'} /> : <JoinInvite />} />
      <Route path="/join-class/:code" element={user ? <Navigate to="/student/dashboard" /> : <JoinClass />} />
      <Route path="/faculty/dashboard" element={<ProtectedRoute role="FACULTY"><FacultyDashboard /></ProtectedRoute>} />
      <Route path="/faculty/students" element={<ProtectedRoute role="FACULTY"><ManageStudents /></ProtectedRoute>} />
      <Route path="/faculty/exams" element={<ProtectedRoute role="FACULTY"><FacultyExams /></ProtectedRoute>} />
      <Route path="/faculty/exams/:id" element={<ProtectedRoute role="FACULTY"><ExamBuilder /></ProtectedRoute>} />
      <Route path="/faculty/monitoring" element={<ProtectedRoute role="FACULTY"><FacultyMonitoring /></ProtectedRoute>} />
      <Route path="/student/dashboard" element={<ProtectedRoute role="STUDENT"><StudentDashboard /></ProtectedRoute>} />
      <Route path="/student/exams" element={<ProtectedRoute role="STUDENT"><StudentExams /></ProtectedRoute>} />
      <Route path="/student/exam/:id" element={<ProtectedRoute role="STUDENT"><TakeExam /></ProtectedRoute>} />
      <Route path="/student/results" element={<ProtectedRoute role="STUDENT"><StudentResults /></ProtectedRoute>} />
      <Route path="/" element={<Navigate to="/login" />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
