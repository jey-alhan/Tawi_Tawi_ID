
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
    LayoutDashboard,
    Users,
    FileText,
    CreditCard,
    Building2,
    ShieldCheck,
    Database,
    LogOut
} from "lucide-react";

import { useAuth } from "../context/AuthContext";

const portalConfig = {
    resident: {
        title: "Resident Portal",
        links: [
            { label: "Dashboard", path: "/resident", icon: LayoutDashboard },
            { label: "My Profile", path: "/resident/profile", icon: Users },
            { label: "Applications", path: "/resident/applications", icon: FileText },
            { label: "Digital ID", path: "/resident/id", icon: CreditCard }
        ]
    },
    barangay_officer: {
        title: "Barangay Officer Portal",
        links: [
            { label: "Dashboard", path: "/barangay", icon: LayoutDashboard },
            { label: "Resident Verification", path: "/barangay/residents", icon: Users },
            { label: "Application Review", path: "/barangay/applications", icon: FileText }
        ]
    },
    municipal_admin: {
        title: "Municipal Admin Portal",
        links: [
            { label: "Dashboard", path: "/municipal", icon: LayoutDashboard },
            { label: "Applications", path: "/municipal/applications", icon: FileText },
            { label: "Residents", path: "/municipal/residents", icon: Users },
            { label: "Blockchain Records", path: "/municipal/blockchain", icon: Database }
        ]
    },
    super_admin: {
        title: "Super Admin Portal",
        links: [
            { label: "Dashboard", path: "/admin", icon: LayoutDashboard },
            { label: "User Management", path: "/admin/users", icon: Users },
            { label: "Barangay Management", path: "/admin/barangays", icon: Building2 },
            { label: "System Monitoring", path: "/admin/monitoring", icon: ShieldCheck }
        ]
    }
};

export default function PortalLayout() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const config = portalConfig[user?.role];

    if (!config) return null;

    const handleLogout = () => {
        logout();
        navigate("/login", { replace: true });
    };

    return (
        <div className="portal">
            <aside className="sidebar">
                <div className="sidebar-brand">
                    <ShieldCheck size={27} />
                    <div>
                        <strong>TAWI-ID</strong>
                        <small>Resident Identification</small>
                    </div>
                </div>

                <p className="sidebar-heading">{config.title}</p>

                <nav>
                    {config.links.map((item) => {
                        const Icon = item.icon;

                        return (
                            <NavLink
                                key={item.path}
                                to={item.path}
                                end={item.path === `/${user.role === "super_admin" ? "admin" : user.role === "municipal_admin" ? "municipal" : user.role === "barangay_officer" ? "barangay" : "resident"}`}
                                className={({ isActive }) =>
                                    `nav-link ${isActive ? "active" : ""}`
                                }
                            >
                                <Icon size={18} />
                                {item.label}
                            </NavLink>
                        );
                    })}
                </nav>

                <button className="logout-button" onClick={handleLogout}>
                    <LogOut size={18} /> Sign Out
                </button>
            </aside>

            <section className="portal-main">
                <header className="topbar">
                    <div>
                        <strong>{config.title}</strong>
                        <p>Provincial Government of Tawi-Tawi</p>
                    </div>

                    <div className="user-info">
                        <span>{user.name}</span>
                        <small>{user.role.replaceAll("_", " ")}</small>
                    </div>
                </header>

                <main className="portal-content">
                    <Outlet />
                </main>
            </section>
        </div>
    );
}
