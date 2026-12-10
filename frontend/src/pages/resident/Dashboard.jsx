
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
  ArrowRight,
  FileText,
  ShieldCheck,
  Clock3,
  AlertCircle,
  MapPin,
  RefreshCw
} from "lucide-react";

import PageHeader from "../../components/PageHeader";
import { getApplications } from "../../services/applicationService";

export default function Dashboard() {
  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadApplication = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getApplications();
      const applications = response.data?.applications || [];

      const latestApplication = [...applications].sort(
        (a, b) =>
          new Date(b.createdAt || 0) -
          new Date(a.createdAt || 0)
      )[0];

      setApplication(latestApplication || null);
    } catch (err) {
      console.error("Failed to load resident application:", err);
      setError("Unable to load your application status.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadApplication();
  }, []);

  const status = application?.status || "not_submitted";

  const statusDetails = {
    submitted: {
      label: "Submitted",
      description: "Your application has been submitted and is waiting for review.",
      icon: FileText
    },
    barangay_review: {
      label: "Under Barangay Review",
      description: "Your Barangay Officer is currently reviewing your application.",
      icon: Clock3
    },
    approved: {
      label: "Barangay Approved",
      description: "Your application was approved and is awaiting Digital ID issuance by the Super Admin.",
      icon: ShieldCheck
    },
    returned: {
      label: "Needs Correction",
      description: "Your application was returned. Please check your application and make the necessary corrections.",
      icon: AlertCircle
    },
    rejected: {
      label: "Rejected",
      description: "Your application was rejected. Please contact your Barangay Officer if you need assistance.",
      icon: AlertCircle
    },
    id_issued: {
      label: "Digital ID Issued",
      description: "Your TAWI-ID has been issued. You can now view your digital resident ID.",
      icon: ShieldCheck
    },
    not_submitted: {
      label: "Not Submitted",
      description: "You haven't submitted a resident identification application yet.",
      icon: FileText
    }
  };

  const currentStatus =
    statusDetails[status] || statusDetails.not_submitted;

  const StatusIcon = currentStatus.icon;

  return (
    <div className="resident-home">

      <PageHeader
        eyebrow="RESIDENT PORTAL"
        title="Welcome to TAWI-ID"
        description="Access your resident identification services and manage your information in one place."
      />

      <section className="resident-home-status">
        <div className="resident-section-heading">
          <div>
            <span className="eyebrow">YOUR RECORD</span>
            <h2>Application Status</h2>
          </div>

          <button
            type="button"
            className="resident-refresh-button"
            onClick={loadApplication}
            disabled={loading}
            title="Refresh application status"
          >
            <RefreshCw
              size={16}
              className={loading ? "is-spinning" : ""}
            />
            Refresh
          </button>
        </div>

        {loading ? (
          <div className="resident-status-message">
            Loading your application status...
          </div>
        ) : error ? (
          <div className="resident-status-message">
            <AlertCircle size={20} />
            <span>{error}</span>
          </div>
        ) : (
          <div className="resident-status-card">
            <div className="resident-status-icon">
              <StatusIcon size={25} />
            </div>

            <div className="resident-status-content">
              <span className="eyebrow">CURRENT STATUS</span>

              <strong>{currentStatus.label}</strong>

              <p>{currentStatus.description}</p>

              {application && (
                <small className="resident-application-reference">
                  Application submitted:{" "}
                  {application.createdAt
                    ? new Date(application.createdAt).toLocaleDateString()
                    : "Date unavailable"}
                </small>
              )}

              <Link
                className="text-link"
                to="/resident/application"
              >
                {application ? "View application" : "Start an application"}
                <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        )}
      </section>

      <section className="resident-home-information">
        <div className="resident-information-icon">
          <MapPin size={21} />
        </div>

        <div>
          <strong>About TAWI-ID</strong>
          <p>
            TAWI-ID provides a digital platform for resident
            registration, Barangay verification, and provincial
            resident identification in Tawi-Tawi.
          </p>
        </div>
      </section>

      <p className="resident-disclaimer">
        TAWI-ID is a supplementary local resident identification
        platform. Digital ID issuance is subject to the required
        verification and approval process.
      </p>

    </div>
  );
}
