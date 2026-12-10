
import { useCallback, useEffect, useState } from "react";

import PortalDashboard from "../../components/PortalDashboard";
import { getApplications } from "../../services/applicationService";

export default function Dashboard() {
    const [stats, setStats] = useState({
        pendingApplications: 0,
        approvedApplications: 0,
        rejectedApplications: 0,
        reviewedApplications: 0
    });

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const loadDashboard = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const response = await getApplications();

            const applications = Array.isArray(response?.data?.applications)
                ? response.data.applications
                : [];

            const pending = applications.filter((application) =>
                ["submitted", "barangay_review", "returned"].includes(
                    application.status
                )
            );

            const approved = applications.filter((application) =>
                ["approved", "id_issued"].includes(application.status)
            );

            const rejected = applications.filter(
                (application) => application.status === "rejected"
            );

            const reviewed = applications.filter((application) => {
                if (Array.isArray(application.reviewHistory)) {
                    return application.reviewHistory.length > 0;
                }

                return [
                    "approved",
                    "rejected",
                    "returned",
                    "id_issued"
                ].includes(application.status);
            });

            setStats({
                pendingApplications: pending.length,
                approvedApplications: approved.length,
                rejectedApplications: rejected.length,
                reviewedApplications: reviewed.length
            });

        } catch (err) {
            console.error("Barangay Dashboard Error:", err);

            setError(
                err.response?.data?.message ||
                "Failed to load Barangay Dashboard statistics."
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadDashboard();
    }, [loadDashboard]);

    return (
        <div>
            <PortalDashboard
                title="Barangay Dashboard"
                description="Monitor resident applications and review activities assigned to your barangay."
                stats={[
                    {
                        label: "Pending applications",
                        value: loading ? "..." : stats.pendingApplications,
                        note: "Awaiting Barangay Officer review"
                    },
                    {
                        label: "Approved applications",
                        value: loading ? "..." : stats.approvedApplications,
                        note: "Approved by your barangay"
                    },
                    {
                        label: "Rejected applications",
                        value: loading ? "..." : stats.rejectedApplications,
                        note: "Applications rejected by your barangay"
                    },
                    {
                        label: "Applications reviewed",
                        value: loading ? "..." : stats.reviewedApplications,
                        note: "Applications with review activity"
                    }
                ]}
            />

            {error && (
                <div className="alert alert-error">
                    <p>{error}</p>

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
                    Barangay statistics loaded successfully.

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
