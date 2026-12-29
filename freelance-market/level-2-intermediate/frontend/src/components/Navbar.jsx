import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import Button from "./ui/Button.jsx";

const linkClass = ({ isActive }) =>
  `rounded-full px-3 py-1 font-display text-sm font-semibold transition ${
    isActive ? "bg-white text-accent-dark" : "hover:bg-white/70"
  }`;

export default function Navbar() {
  const { user, loading, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const isHome = pathname === "/"; // the home page already shows the brand in its hero

  async function handleLogout() {
    await logout();
    navigate("/");
  }

  return (
    // A soft sky-blue pill that floats at the top: no border line under it.
    <header className="sticky top-0 z-20 bg-white/90 px-4 pb-2 pt-3 backdrop-blur">
      <nav className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 rounded-3xl bg-tint px-5 py-2.5 sm:rounded-full">
        {!isHome && (
          <Link to="/" className="font-display text-2xl font-extrabold tracking-tight">
            Freelance<span className="text-accent">Market</span>
          </Link>
        )}

        <div className="ml-auto flex flex-wrap items-center gap-x-3 gap-y-2">
          <NavLink to="/" end className={linkClass}>
            Projects
          </NavLink>
          {user?.role === "client" && (
            <NavLink to="/projects/new" className={linkClass}>
              Post a project
            </NavLink>
          )}

          {loading ? null : user ? (
            <div className="flex items-center gap-3">
              <span className="font-num text-xs">
                {user.name} <span className="text-muted">({user.role})</span>
              </span>
              <Button variant="ghost" onClick={handleLogout}>
                Log out
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <NavLink to="/login" className={linkClass}>
                Log in
              </NavLink>
              <Link
                to="/signup"
                className="rounded-full bg-accent-soft px-4 py-1.5 font-display text-sm font-bold text-ink transition hover:bg-accent"
              >
                Sign up
              </Link>
            </div>
          )}
        </div>
      </nav>
    </header>
  );
}