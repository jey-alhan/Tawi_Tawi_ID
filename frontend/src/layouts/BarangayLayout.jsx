
import {
  NavLink,
  Outlet,
  useNavigate
} from "react-router-dom";

import {
  LayoutDashboard,
  Users,
  ClipboardCheck,
  LogOut,
  Blocks
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import Logo from "../components/Logo";

const links = [
  ["/barangay", "Dashboard", LayoutDashboard, true],
  ["/barangay/residents", "Residents", Users],
  ["/barangay/applications", "Application Review", ClipboardCheck],
  ["/barangay/blockchain", "Blockchain Records", Blocks]
];

export default function BarangayLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="admin-shell">
      <aside className="desktop-sidebar">
        <Logo light />

        <p className="sidebar-label">
          BARANGAY OFFICE
        </p>

        <nav className="side-nav">
          {links.map(
            ([to, label, Icon, end]) => (
              <NavLink
                key={to}
                to={to}
                end={!!end}
                className={({ isActive }) =>
                  isActive
                    ? "side-link active"
                    : "side-link"
                }
              >
                <Icon size={18} />
                {label}
              </NavLink>
            )
          )}
        </nav>

        <button
          className="side-logout"
          onClick={() => {
            logout();
            navigate("/portals", { replace: true });
          }}
        >
          <LogOut size={17} />
          Sign out
        </button>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <div>
            <strong>Barangay Officer Portal</strong>
            <small>
              Resident verification and application review
            </small>
          </div>

          <div className="account-chip">
            <span className="avatar">
              {user?.name?.[0]?.toUpperCase() || "B"}
            </span>

            <span>
              {user?.name}
              <small>Barangay Officer</small>
            </span>
          </div>
        </header>

        <main className="admin-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
