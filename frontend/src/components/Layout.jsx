import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import { useClerk } from '@clerk/clerk-react';
import {
  HiOutlineDocumentText, HiOutlineShieldCheck, HiOutlineLogout,
  HiOutlineHome, HiOutlineClipboardList, HiOutlineTrendingUp, HiOutlineUsers
} from 'react-icons/hi';

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const { signOut } = useClerk();
  const navigate = useNavigate();
  const isFaculty = user?.role === 'FACULTY';

  const facultyLinks = [
    { to: '/faculty/dashboard',  icon: <HiOutlineHome />,          label: 'Dashboard' },
    { to: '/faculty/students',   icon: <HiOutlineUsers />,         label: 'Students' },
    { to: '/faculty/exams',      icon: <HiOutlineDocumentText />,  label: 'Exams' },
    { to: '/faculty/monitoring', icon: <HiOutlineShieldCheck />,   label: 'Monitoring' },
  ];

  const studentLinks = [
    { to: '/student/dashboard', icon: <HiOutlineHome />,          label: 'Dashboard' },
    { to: '/student/exams',     icon: <HiOutlineClipboardList />, label: 'Available Exams' },
    { to: '/student/results',   icon: <HiOutlineTrendingUp />,    label: 'My Results' },
  ];

  const links = isFaculty ? facultyLinks : studentLinks;

  const handleLogout = async () => {
    logout(); // clear local state + localStorage
    if (isFaculty) {
      // Faculty signed in via Clerk — sign out of Clerk too
      await signOut();
    }
    navigate('/login', { replace: true });
  };

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-logo">🛡️ ExamGuard</div>
        <div className="sidebar-subtitle">Secure Examination System</div>

        <nav className="sidebar-nav">
          {links.map(link => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            >
              <span className="icon">{link.icon}</span>
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-user">
          <div className="sidebar-avatar">
            {user?.name?.charAt(0)?.toUpperCase() || '?'}
          </div>
          <div className="sidebar-user-info">
            <div className="sidebar-user-name">{user?.name || 'User'}</div>
            <div className="sidebar-user-role">{user?.role}</div>
          </div>
          <button
            className="btn btn-icon btn-secondary"
            title="Logout"
            onClick={handleLogout}
            style={{ marginLeft: 'auto' }}
          >
            <HiOutlineLogout />
          </button>
        </div>
      </aside>

      <main className="main-content">{children}</main>
    </div>
  );
}
