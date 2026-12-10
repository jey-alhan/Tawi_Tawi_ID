import {
  NavLink,
  Outlet,
  useNavigate
} from "react-router-dom";

import {
  LayoutDashboard,
  Users,
  ClipboardCheck,
  Database,
  LogOut
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import Logo from "../components/Logo";

const links = [
  ["/municipal", "Dashboard", LayoutDashboard, true],
  ["/municipal/applications", "Applications", ClipboardCheck],
  ["/municipal/residents", "Residents", Users],
  ["/municipal/blockchain", "Blockchain Records", Database]
];

export default function MunicipalLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="admin-shell">
      <aside className="desktop-sidebar">
        <Logo light />

        <p className="sidebar-label">
          MUNICIPAL OFFICE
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
            navigate("/portals");
          }}
        >
          <LogOut size={17} />
          Sign out
        </button>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <div>
            <strong>Municipal Admin Portal</strong>
            <small>
              Municipal approval and resident management
            </small>
          </div>

          <div className="account-chip">
            <span className="avatar">
              {user?.name?.[0]?.toUpperCase() || "M"}
            </span>

            <span>
              {user?.name}
              <small>Municipal Administrator</small>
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