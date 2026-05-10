import axios from 'axios';

const API_BASE_URL = 'http://localhost:8080/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add JWT token — always gets fresh token from localStorage
api.interceptors.request.use(
  async (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Only redirect to login if it's not a faculty/student API call
      // (those might just need a token refresh, not a full logout)
      const url = error.config?.url || '';
      const isAuthCall = url.includes('/auth/me') || url.includes('/auth/login');
      if (isAuthCall) {
        localStorage.removeItem('token');
        localStorage.removeItem('studentUser');
        window.location.href = '/login';
      }
      // For other 401s (faculty/student endpoints), just reject — don't redirect
    }
    return Promise.reject(error);
  }
);

// Auth APIs
export const authAPI = {
  googleLogin: (credential) => api.post('/auth/google', { credential }),
  login: (data) => api.post('/auth/login', data),
  studentLogin: (data) => api.post('/auth/student-login', data),
  getInviteDetails: (token) => api.get(`/auth/invite/${token}`),
  acceptInvite: (data) => api.post('/auth/invite/accept', data),
  me: () => api.get('/auth/me'),
  // Class join (self-registration)
  validateClassCode: (code) => api.get(`/auth/class/${code}`),
  joinClass: (data) => api.post('/auth/class/join', data),
};

// Faculty APIs
export const facultyAPI = {
  getDashboard: () => api.get('/faculty/dashboard'),
  getExams: () => api.get('/faculty/exams'),
  getExam: (id) => api.get(`/faculty/exams/${id}`),
  createExam: (data) => api.post('/faculty/exams', data),
  updateExam: (id, data) => api.put(`/faculty/exams/${id}`, data),
  deleteExam: (id) => api.delete(`/faculty/exams/${id}`),
  toggleExam: (id) => api.put(`/faculty/exams/${id}/toggle`),
  addQuestion: (examId, data) => api.post(`/faculty/exams/${examId}/questions`, data),
  getQuestions: (examId) => api.get(`/faculty/exams/${examId}/questions`),
  updateQuestion: (id, data) => api.put(`/faculty/questions/${id}`, data),
  deleteQuestion: (id) => api.delete(`/faculty/questions/${id}`),
  getExamAttempts: (examId) => api.get(`/faculty/exams/${examId}/attempts`),
  flagAttempt: (id, reason) => api.put(`/faculty/attempts/${id}/flag`, { reason }),
  createStudent: (data) => api.post('/faculty/students', data),
  getStudents: () => api.get('/faculty/students'),
  getStudentCount: () => api.get('/faculty/students/count'),
  getClassJoinCode: () => api.get('/faculty/class-join-code'),
  regenerateClassJoinCode: () => api.post('/faculty/class-join-code/regenerate'),
  toggleClassJoinCode: () => api.post('/faculty/class-join-code/toggle'),
  clearStudents: () => api.delete('/faculty/students'),
};

// Student APIs
export const studentAPI = {
  getDashboard: () => api.get('/student/dashboard'),
  getExams: () => api.get('/student/exams'),
  startExam: (examId) => api.post(`/student/exams/${examId}/start`),
  submitExam: (attemptId, answers) => api.post(`/student/attempts/${attemptId}/submit`, { answers }),
  reportWarning: (attemptId, reason) => api.post(`/student/attempts/${attemptId}/warning`, { reason }),
  getAttempts: () => api.get('/student/attempts'),
};

// Monitoring APIs
export const monitoringAPI = {
  getRecentLogs: () => api.get('/monitoring/logs'),
  getAttemptLogs: (attemptId) => api.get(`/monitoring/logs/attempt/${attemptId}`),
  getUserLogs: (userId) => api.get(`/monitoring/logs/user/${userId}`),
  clearLogs: () => api.delete('/monitoring/logs'),
};

export default api;
