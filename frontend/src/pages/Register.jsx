import { Navigate } from 'react-router-dom';

// Registration is handled by Clerk via the /sign-up route.
// This component just redirects there to avoid a dead route.
export default function Register() {
  return <Navigate to="/sign-up" replace />;
}
