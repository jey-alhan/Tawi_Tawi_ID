
import { useEffect, useState } from "react";
import PageHeader from "../../components/PageHeader";
import StatusBadge from "../../components/StatusBadge";
import Loading from "../../components/Loading";
import EmptyState from "../../components/EmptyState";
import { getApplications } from "../../services/applicationService";

const statusDetails = {
  submitted: {
    title: "Application Submitted",
    description: "Your application has been successfully submitted and is waiting for Barangay review."
  },
  barangay_review: {
    title: "Under Barangay Review",
    description: "Your Barangay Officer is currently reviewing your application."
  },
  approved: {
    title: "Approved — Awaiting ID Issuance",
    description: "Your Barangay Officer approved your application. The Super Admin must issue your digital resident ID."
  },
  rejected: {
    title: "Application Rejected",
    description: "Your application was rejected. Check the remarks below for more information."
  },
  returned: {
    title: "Action Required",
    description: "Your application was returned. Please review the remarks and coordinate the necessary corrections."
  },
  id_issued: {
    title: "Digital Resident ID Issued",
    description: "Your digital resident ID has been issued. You can now view it in your Digital ID page."
  }
};

export default function ApplicationStatus() {
  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    const loadApplication = async () => {
      try {
        setLoading(true);
        setError("");

        const { data } = await getApplications();

        if (!active) return;

        const applications = data.applications || [];

        setApplication(applications[0] || null);
      } catch (err) {
        if (active) {
          setError(
            err.response?.data?.message ||
            "Unable to load your application status."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadApplication();

    return () => {
      active = false;
    };
  }, []);

  return (
    <>
      <PageHeader
        title="Application Status"
        description="Follow the progress of your resident identification application."
      />

      <section className="content-panel">
        {loading ? (
          <Loading />
        ) : error ? (
          <p className="error-message" role="alert">
            {error}
          </p>
        ) : !application ? (
          <EmptyState
            title="No Application Found"
            description="You have not submitted a resident identification application yet."
          />
        ) : (
          <>
            <div className="status-heading">
              <StatusBadge status={application.status} />

              <h3>
                {statusDetails[application.status]?.title ||
                  "Application Processing"}
              </h3>

              <p className="muted">
                {statusDetails[application.status]?.description ||
                  "Your application status is being processed."}
              </p>
            </div>

            <div className="application-details">
              <p>
                <strong>Application Type:</strong>{" "}
                {String(application.applicationType || "")
                  .replaceAll("_", " ")}
              </p>

              <p>
                <strong>Submitted:</strong>{" "}
                {application.createdAt
                  ? new Date(application.createdAt).toLocaleString()
                  : "Not available"}
              </p>

              {application.reviewedAt && (
                <p>
                  <strong>Last Reviewed:</strong>{" "}
                  {new Date(application.reviewedAt).toLocaleString()}
                </p>
              )}

              {application.remarks && (
                <div className="application-remarks">
                  <strong>Review Remarks</strong>
                  <p>{application.remarks}</p>
                </div>
              )}
            </div>
          </>
        )}
      </section>
    </>
  );
}
