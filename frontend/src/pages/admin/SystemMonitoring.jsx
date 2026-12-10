
import { useCallback, useEffect, useState } from "react";

import PageHeader from "../../components/PageHeader";
import api from "../../services/api";
import {
  getApplications,
  reviewApplication,
} from "../../services/applicationService";
import { getAdminDashboardStats } from "../../services/adminService";

export default function SystemMonitoring() {
  const [backend, setBackend] = useState("Checking...");
  const [database, setDatabase] = useState("Checking...");
  const [stats, setStats] = useState(null);
  const [applications, setApplications] = useState([]);
  const [lastChecked, setLastChecked] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);

  const loadMonitoring = useCallback(async () => {
    try {
      setError("");

      // Backend and database health
      try {
        const healthResponse = await api.get("/health");

        setBackend(
          healthResponse.data.success ? "Online" : "Unavailable"
        );

        setDatabase(
          healthResponse.data.database || "Unknown"
        );
      } catch {
        setBackend("Offline");
        setDatabase("Unavailable");
      }

      // Dashboard statistics
      try {
        const statsResponse = await getAdminDashboardStats();

        if (statsResponse.data.success) {
          setStats(statsResponse.data.stats);
        }
      } catch (err) {
        setError(
          err.response?.data?.message ||
            "Unable to retrieve database statistics."
        );
      }

      // Resident applications
      try {
        const applicationResponse = await getApplications();

        setApplications(
          applicationResponse.data.applications || []
        );
      } catch (err) {
        setError(
          err.response?.data?.message ||
            "Unable to retrieve resident applications."
        );
      }

      setLastChecked(new Date());
    } catch {
      setError("Monitoring request failed.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMonitoring();

    const interval = setInterval(loadMonitoring, 10000);

    return () => clearInterval(interval);
  }, [loadMonitoring]);

  const statusColor = (status) => {
    if (status === "Online" || status === "Connected") {
      return "#16a34a";
    }

    if (status === "Checking...") {
      return "#d97706";
    }

    return "#dc2626";
  };

  const getResidentName = (resident) => {
    if (!resident) return "Unknown Resident";

    return [
      resident.firstName,
      resident.middleName,
      resident.lastName,
      resident.suffix,
    ]
      .filter(Boolean)
      .join(" ");
  };

  const getApplicationType = (type) => {
    const labels = {
      new_registration: "New Registration",
      information_update: "Information Update",
      replacement: "ID Replacement",
    };

    return labels[type] || type || "Not specified";
  };

  const handleDecision = async (application, status) => {
    if (processingId) return;

    const isApproval = status === "approved";

    const remarks = window.prompt(
      isApproval
        ? "Enter approval remarks (optional):"
        : "Enter the reason for rejecting this application:"
    );

    if (remarks === null) return;

    if (!isApproval && !remarks.trim()) {
      alert("Please provide a reason for rejecting this application.");
      return;
    }

    const confirmed = window.confirm(
      isApproval
        ? "Are you sure you want to approve this resident application?"
        : "Are you sure you want to reject this resident application?"
    );

    if (!confirmed) return;

    try {
      setProcessingId(application._id);
      setError("");
      setSuccess("");

      await reviewApplication(application._id, {
        status,
        remarks: remarks.trim(),
      });

      setSuccess(
        isApproval
          ? "Resident application approved successfully."
          : "Resident application rejected successfully."
      );

      await loadMonitoring();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to process this application."
      );
    } finally {
      setProcessingId(null);
    }
  };

  const pendingApplications = applications.filter(
    (application) => application.status === "municipal_review"
  );

  const statusLabel = (status) => {
    const labels = {
      submitted: "Submitted",
      barangay_review: "Barangay Review",
      municipal_review: "Municipal Review",
      approved: "Approved",
      rejected: "Rejected",
      returned: "Returned",
    };

    return labels[status] || status;
  };

  return (
    <>
      <PageHeader
        title="System Monitoring"
        description="Monitor system health, database records, and resident application approvals."
      />

      {/* SYSTEM HEALTH */}
      <section className="content-panel">
        <div className="monitoring-header">
          <div>
            <h2>System Health</h2>
            <p>Automatically refreshes every 10 seconds.</p>
          </div>

          <button
            type="button"
            onClick={loadMonitoring}
            disabled={loading}
          >
            Refresh now
          </button>
        </div>

        <div className="monitoring-grid">
          <div className="monitoring-card">
            <span>Backend API</span>
            <strong style={{ color: statusColor(backend) }}>
              {backend}
            </strong>
            <small>http://localhost:5000</small>
          </div>

          <div className="monitoring-card">
            <span>MongoDB Database</span>
            <strong style={{ color: statusColor(database) }}>
              {database}
            </strong>
            <small>Database: tawi_id</small>
          </div>

          <div className="monitoring-card">
            <span>Monitoring Interval</span>
            <strong>10 seconds</strong>
            <small>Automatic health checks</small>
          </div>
        </div>
      </section>

      {/* DATABASE RECORDS */}
      <section className="content-panel">
        <h2>Database Records</h2>
        <p>Current record counts retrieved from MongoDB.</p>

        {stats ? (
          <div className="monitoring-grid">
            <div className="monitoring-card">
              <span>Total Users</span>
              <strong>{stats.users ?? 0}</strong>
            </div>

            <div className="monitoring-card">
              <span>Resident Profiles</span>
              <strong>{stats.residents ?? 0}</strong>
            </div>

            <div className="monitoring-card">
              <span>Registered Barangays</span>
              <strong>{stats.barangays ?? 0}</strong>
            </div>

            <div className="monitoring-card">
              <span>Pending Applications</span>
              <strong>{stats.pendingApplications ?? 0}</strong>
            </div>

            <div className="monitoring-card">
              <span>Approved Applications</span>
              <strong>{stats.approvedApplications ?? 0}</strong>
            </div>
          </div>
        ) : (
          <p>Database statistics are currently unavailable.</p>
        )}
      </section>

      {/* APPLICATION APPROVAL */}
      <section className="content-panel">
        <div className="monitoring-header">
          <div>
            <h2>Resident Application Approval</h2>
            <p>
              Review applications forwarded by Barangay Officers.
            </p>
          </div>

          <span className="application-pending-count">
            {pendingApplications.length} Pending
          </span>
        </div>

        {success && (
          <div className="barangay-success">
            {success}
          </div>
        )}

        {error && (
          <div className="alert alert-error">
            {error}
          </div>
        )}

        {loading ? (
          <p>Loading applications...</p>
        ) : pendingApplications.length === 0 ? (
          <div className="application-empty">
            <h3>No applications awaiting approval</h3>
            <p>
              Applications forwarded by Barangay Officers will appear here.
            </p>
          </div>
        ) : (
          <div className="admin-approval-list">
            {pendingApplications.map((application) => {
              const resident = application.resident || {};

              return (
                <article
                  className="admin-approval-card"
                  key={application._id}
                >
                  <div className="admin-approval-header">
                    <div>
                      <h3>{getResidentName(resident)}</h3>
                      <span>
                        {resident.residentId || "Resident ID not issued"}
                      </span>
                    </div>

                    <span className="application-status status-municipal_review">
                      Awaiting Approval
                    </span>
                  </div>

                  <div className="admin-approval-details">
                    <div>
                      <span>Application Type</span>
                      <strong>
                        {getApplicationType(application.applicationType)}
                      </strong>
                    </div>

                    <div>
                      <span>Barangay</span>
                      <strong>
                        {resident.address?.barangay || "Not specified"}
                      </strong>
                    </div>

                    <div>
                      <span>Municipality</span>
                      <strong>
                        {resident.address?.municipality || "Not specified"}
                      </strong>
                    </div>

                    <div>
                      <span>Contact Number</span>
                      <strong>
                        {resident.contactNumber || "Not provided"}
                      </strong>
                    </div>

                    <div>
                      <span>Date Submitted</span>
                      <strong>
                        {application.createdAt
                          ? new Date(application.createdAt).toLocaleDateString()
                          : "Not available"}
                      </strong>
                    </div>
                  </div>

                  <div className="admin-approval-actions">
                    <button
                      type="button"
                      disabled={processingId !== null}
                      onClick={() =>
                        handleDecision(application, "approved")
                      }
                    >
                      {processingId === application._id
                        ? "Processing..."
                        : "Approve Application"}
                    </button>

                    <button
                      type="button"
                      className="admin-reject-button"
                      disabled={processingId !== null}
                      onClick={() =>
                        handleDecision(application, "rejected")
                      }
                    >
                      Reject
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* LAST CHECK */}
      <section className="content-panel">
        <p className="monitoring-last-check">
          Last checked:{" "}
          {lastChecked
            ? lastChecked.toLocaleString()
            : "Waiting for first check..."}
        </p>
      </section>
    </>
  );
}
