
import { useCallback, useEffect, useState } from "react";

import PageHeader from "../../components/PageHeader";
import {
    getApplications,
    reviewApplication
} from "../../services/applicationService";

const STATUS_LABELS = {
    submitted: "Submitted",
    barangay_review: "Barangay Review",
    approved: "Approved",
    rejected: "Rejected",
    returned: "Returned",
    id_issued: "Digital ID Issued"
};

export default function Applications() {
    const [applications, setApplications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [filter, setFilter] = useState("all");
    const [search, setSearch] = useState("");
    const [activeReview, setActiveReview] = useState(null);
    const [remarks, setRemarks] = useState("");
    const [submitting, setSubmitting] = useState(false);

    const loadApplications = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const response = await getApplications();
            const data = response.data;

            const list = Array.isArray(data?.applications)
                ? data.applications
                : Array.isArray(data?.data?.applications)
                ? data.data.applications
                : Array.isArray(data)
                ? data
                : [];

            setApplications(list);
        } catch (err) {
            console.error("APPLICATION LOAD ERROR:", err);
            setApplications([]);
            setError(
                err.response?.data?.message ||
                "Unable to load applications. Please check your connection."
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadApplications();
    }, [loadApplications]);

    const handleReview = async (applicationId, status) => {
        if (submitting) return;

        if (["rejected", "returned"].includes(status) && !remarks.trim()) {
            setError("Please provide remarks for this decision.");
            return;
        }

        const confirmation = {
            barangay_review: "Start or resume reviewing this application?",
            approved: "Approve this application? The Super Admin must still issue the digital Resident ID.",
            rejected: "Are you sure you want to reject this application?",
            returned: "Return this application to the resident for correction?"
        };

        if (!window.confirm(confirmation[status])) return;

        try {
            setSubmitting(true);
            setError("");
            setSuccess("");

            await reviewApplication(applicationId, {
                status,
                remarks: remarks.trim()
            });

            const messages = {
                barangay_review: "Application review started successfully.",
                approved: "Application approved. It is now awaiting Super Admin ID issuance.",
                rejected: "Application rejected successfully.",
                returned: "Application returned to the resident successfully."
            };

            setSuccess(messages[status]);
            setActiveReview(null);
            setRemarks("");

            await loadApplications();
        } catch (err) {
            console.error("APPLICATION REVIEW ERROR:", err);
            setError(
                err.response?.data?.message ||
                "Failed to submit the review decision."
            );
        } finally {
            setSubmitting(false);
        }
    };

    const getResidentName = (resident) => {
        if (!resident || typeof resident !== "object") {
            return "Unknown Resident";
        }

        return [
            resident.firstName,
            resident.middleName,
            resident.lastName,
            resident.suffix
        ].filter(Boolean).join(" ") || "Unknown Resident";
    };

    const filteredApplications = applications.filter((application) => {
        const resident =
            typeof application.resident === "object"
                ? application.resident || {}
                : {};

        const residentName = getResidentName(resident).toLowerCase();
        const residentId = String(resident.residentId || "").toLowerCase();
        const applicationId = String(application._id || "").toLowerCase();
        const searchValue = search.trim().toLowerCase();

        const matchesSearch =
            residentName.includes(searchValue) ||
            residentId.includes(searchValue) ||
            applicationId.includes(searchValue);

        const matchesFilter =
            filter === "all" || application.status === filter;

        return matchesSearch && matchesFilter;
    });

    const pendingCount = applications.filter((application) =>
        ["submitted", "barangay_review", "returned"].includes(application.status)
    ).length;

    const approvedCount = applications.filter(
        (application) => application.status === "approved"
    ).length;

    const rejectedCount = applications.filter(
        (application) => application.status === "rejected"
    ).length;

    const reviewedCount = approvedCount + rejectedCount;

    return (
        <>
            <PageHeader
                title="Application Review"
                description="Review applications submitted by residents assigned to your barangay."
            />

            <section className="content-panel">
                <div className="application-summary">
                    <div className="application-summary-card">
                        <span>Total Applications</span>
                        <strong>{applications.length}</strong>
                    </div>

                    <div className="application-summary-card">
                        <span>Pending Review</span>
                        <strong>{pendingCount}</strong>
                    </div>

                    <div className="application-summary-card">
                        <span>Approved</span>
                        <strong>{approvedCount}</strong>
                    </div>

                    <div className="application-summary-card">
                        <span>Rejected</span>
                        <strong>{rejectedCount}</strong>
                    </div>
                </div>

                {error && (
                    <div className="users-error" role="alert">
                        {error}
                    </div>
                )}

                {success && (
                    <div className="barangay-success" role="status">
                        {success}
                    </div>
                )}

                <div className="applications-toolbar">
                    <input
                        type="search"
                        placeholder="Search resident name or ID..."
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                    />

                    <select
                        value={filter}
                        onChange={(event) => setFilter(event.target.value)}
                    >
                        <option value="all">All Applications</option>
                        <option value="submitted">Submitted</option>
                        <option value="barangay_review">Barangay Review</option>
                        <option value="approved">Approved</option>
                        <option value="rejected">Rejected</option>
                        <option value="returned">Returned</option>
                        <option value="id_issued">Digital ID Issued</option>
                    </select>

                    <button
                        type="button"
                        className="secondary-button"
                        onClick={loadApplications}
                        disabled={loading}
                    >
                        {loading ? "Loading..." : "Refresh"}
                    </button>
                </div>

                {loading ? (
                    <div className="application-empty">
                        Loading applications...
                    </div>
                ) : filteredApplications.length === 0 ? (
                    <div className="application-empty">
                        <h3>No applications found</h3>
                        <p>
                            No applications match your search or selected filter.
                        </p>
                    </div>
                ) : (
                    <div className="applications-list">
                        {filteredApplications.map((application) => {
                            const resident =
                                typeof application.resident === "object"
                                    ? application.resident || {}
                                    : {};

                            const submittedBy =
                                typeof application.submittedBy === "object"
                                    ? application.submittedBy || {}
                                    : {};

                            const isReviewing =
                                activeReview === application._id;

                            const canStartReview = [
                                "submitted",
                                "returned"
                            ].includes(application.status);

                            const canDecide =
                                application.status === "barangay_review";

                            const canReview = canStartReview || canDecide;

                            return (
                                <article
                                    className="application-card"
                                    key={application._id}
                                >
                                    <div className="application-card-header">
                                        <div>
                                            <h3>{getResidentName(resident)}</h3>
                                            <span className="application-resident-id">
                                                {resident.residentId ||
                                                    "Resident ID not issued"}
                                            </span>
                                        </div>

                                        <span
                                            className={`application-status status-${application.status}`}
                                        >
                                            {STATUS_LABELS[application.status] ||
                                                application.status}
                                        </span>
                                    </div>

                                    <div className="application-details">
                                        <div>
                                            <span>Application Type</span>
                                            <strong>
                                                {(application.applicationType || "")
                                                    .replaceAll("_", " ")
                                                    .replace(/\b\w/g, (letter) =>
                                                        letter.toUpperCase()
                                                    ) || "Not specified"}
                                            </strong>
                                        </div>

                                        <div>
                                            <span>Barangay</span>
                                            <strong>
                                                {resident.address?.barangay ||
                                                    "Not specified"}
                                            </strong>
                                        </div>

                                        <div>
                                            <span>Municipality</span>
                                            <strong>
                                                {resident.address?.municipality ||
                                                    "Not specified"}
                                            </strong>
                                        </div>

                                        <div>
                                            <span>Submitted</span>
                                            <strong>
                                                {application.createdAt
                                                    ? new Date(application.createdAt)
                                                        .toLocaleDateString()
                                                    : "Not available"}
                                            </strong>
                                        </div>

                                        <div>
                                            <span>Applicant Email</span>
                                            <strong>
                                                {submittedBy.email ||
                                                    "Not available"}
                                            </strong>
                                        </div>

                                        <div>
                                            <span>Contact Number</span>
                                            <strong>
                                                {resident.contactNumber ||
                                                    "Not provided"}
                                            </strong>
                                        </div>
                                    </div>

                                    {application.remarks && (
                                        <div className="application-remarks">
                                            <strong>Latest Remarks:</strong>
                                            <p>{application.remarks}</p>
                                        </div>
                                    )}

                                    {canReview && (
                                        <div className="application-actions">
                                            {!isReviewing ? (
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setActiveReview(application._id);
                                                        setRemarks("");
                                                        setError("");
                                                        setSuccess("");
                                                    }}
                                                >
                                                    {canStartReview
                                                        ? application.status === "returned"
                                                            ? "Resume Review"
                                                            : "Start Review"
                                                        : "Continue Review"}
                                                </button>
                                            ) : (
                                                <div className="application-review-form">
                                                    <label htmlFor={`remarks-${application._id}`}>
                                                        Review Remarks
                                                    </label>

                                                    <textarea
                                                        id={`remarks-${application._id}`}
                                                        rows="3"
                                                        placeholder="Enter review notes or reason for your decision..."
                                                        value={remarks}
                                                        onChange={(event) =>
                                                            setRemarks(event.target.value)
                                                        }
                                                    />

                                                    <div className="application-review-buttons">
                                                        {canStartReview && (
                                                            <button
                                                                type="button"
                                                                disabled={submitting}
                                                                onClick={() =>
                                                                    handleReview(
                                                                        application._id,
                                                                        "barangay_review"
                                                                    )
                                                                }
                                                            >
                                                                {submitting
                                                                    ? "Processing..."
                                                                    : "Start Review"}
                                                            </button>
                                                        )}

                                                        {canDecide && (
                                                            <>
                                                                <button
                                                                    type="button"
                                                                    className="application-approve-button"
                                                                    disabled={submitting}
                                                                    onClick={() =>
                                                                        handleReview(
                                                                            application._id,
                                                                            "approved"
                                                                        )
                                                                    }
                                                                >
                                                                    {submitting
                                                                        ? "Processing..."
                                                                        : "Approve"}
                                                                </button>

                                                                <button
                                                                    type="button"
                                                                    className="application-reject-button"
                                                                    disabled={submitting}
                                                                    onClick={() =>
                                                                        handleReview(
                                                                            application._id,
                                                                            "rejected"
                                                                        )
                                                                    }
                                                                >
                                                                    Reject
                                                                </button>
                                                            </>
                                                        )}

                                                        {canDecide && (
                                                            <button
                                                                type="button"
                                                                className="application-return-button"
                                                                disabled={submitting}
                                                                onClick={() =>
                                                                    handleReview(
                                                                        application._id,
                                                                        "returned"
                                                                    )
                                                                }
                                                            >
                                                                Return to Resident
                                                            </button>
                                                        )}

                                                        <button
                                                            type="button"
                                                            className="secondary-button"
                                                            disabled={submitting}
                                                            onClick={() => {
                                                                setActiveReview(null);
                                                                setRemarks("");
                                                            }}
                                                        >
                                                            Cancel
                                                        </button>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </article>
                            );
                        })}
                    </div>
                )}

                <p className="applications-footer">
                    Showing {filteredApplications.length} of{" "}
                    {applications.length} applications
                    {" · "}
                    {reviewedCount} completed decisions
                </p>
            </section>
        </>
    );
}
