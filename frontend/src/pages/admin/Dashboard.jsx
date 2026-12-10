
import { useEffect, useState } from "react";

import PortalDashboard from "../../components/PortalDashboard";
import { getAdminDashboardStats } from "../../services/adminService";

export default function Dashboard() {
    const [stats, setStats] = useState({
        users: 0,
        residents: 0,
        barangays: 0,
        pendingApplications: 0,
        approvedApplications: 0
    });

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        loadDashboard();
    }, []);

    async function loadDashboard() {
        try {
            setLoading(true);
            setError("");

            const response = await getAdminDashboardStats();

            if (response.data.success) {
                setStats(response.data.stats);
            } else {
                setError("Unable to load dashboard statistics.");
            }

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Failed to connect to the dashboard API."
            );
        } finally {
            setLoading(false);
        }
    }

    return (
        <div>
            <PortalDashboard
                title="Super Admin Dashboard"
                description="Manage users, barangays, and overall TAWI-ID operations."
                stats={[
                    {
                        label: "Total users",
                        value: loading ? "..." : stats.users,
                        note: "Registered system accounts"
                    },
                    {
                        label: "Resident profiles",
                        value: loading ? "..." : stats.residents,
                        note: "Records in the resident database"
                    },
                    {
                        label: "Registered barangays",
                        value: loading ? "..." : stats.barangays,
                        note: "Barangay records in the database"
                    },
                    {
                        label: "Pending applications",
                        value: loading ? "..." : stats.pendingApplications,
                        note: "Awaiting review or approval"
                    },
                    {
                        label: "Approved applications",
                        value: loading ? "..." : stats.approvedApplications,
                        note: "Applications approved by municipal administration"
                    }
                ]}
            />

            {error && (
                <div className="alert alert-error">
                    {error}
                    <button
                        type="button"
                        onClick={loadDashboard}
                        disabled={loading}
                    >
                        Try again
                    </button>
                </div>
            )}

            {!loading && !error && (
                <p className="dashboard-update-note">
                    Dashboard data loaded from the TAWI-ID database.
                    <button
                        type="button"
                        onClick={loadDashboard}
                        disabled={loading}
                    >
                        Refresh statistics
                    </button>
                </p>
            )}
        </div>
    );
}
