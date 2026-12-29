import { Link, Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import Spinner from "./ui/Spinner.jsx";

// Wrap a page to require login, and optionally one of the listed roles.
export default function ProtectedRoute({ roles, children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Spinner label="Checking session" />
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;

  if (roles && !roles.includes(user.role)) {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-line bg-white p-6 text-center">
        <h1 className="text-xl font-bold">Access denied</h1>
        <p className="mt-2 font-serif italic text-muted">Your account type can&apos;t open this page.</p>
        <Link to="/" className="mt-4 inline-block text-sm font-medium text-accent-dark">
          Back to projects
        </Link>
      </div>
    );
  }
  return children;
}