
import {
    NavLink,
    Outlet,
    useNavigate
} from "react-router-dom";

import {
    LayoutDashboard,
    Users,
    Building2,
    Activity,
    Settings,
    LogOut,
    FileText,
    Blocks
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import Logo from "../components/Logo";

const links = [
    ["/admin", "Dashboard", LayoutDashboard, true],
    ["/admin/applications", "Applications", FileText],
    ["/admin/users", "User Management", Users],
    ["/admin/barangays", "Barangay Management", Building2],
    ["/admin/blockchain", "Blockchain Records", Blocks],
    ["/admin/monitoring", "System Monitoring", Activity],
    ["/admin/settings", "Settings", Settings]
];

export default function AdminLayout() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const signOut = () => {
        logout();
        navigate("/portals", { replace: true });
    };

    return (
        <div className="admin-shell">
            <aside className="desktop-sidebar">
                <Logo light />

                <p className="sidebar-label">
                    SUPER ADMINISTRATION
                </p>

                <nav className="side-nav">
                    {links.map(([to, label, Icon, end]) => (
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
                    ))}
                </nav>

                <button
                    className="side-logout"
                    onClick={signOut}
                >
                    <LogOut size={17} />
                    Sign out
                </button>
            </aside>

            <div className="admin-main">
                <header className="admin-topbar">
                    <div>
                        <strong>Super Admin Portal</strong>
                        <small>
                            Provincial Government of Tawi-Tawi
                        </small>
                    </div>

                    <div className="account-chip">
                        <span className="avatar">
                            {user?.name?.[0]?.toUpperCase() || "A"}
                        </span>

                        <span>
                            {user?.name}
                            <small>Super Administrator</small>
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
