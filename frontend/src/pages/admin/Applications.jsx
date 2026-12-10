
import { useEffect, useMemo, useState } from "react";
import {
    Search,
    RefreshCw,
    FileText,
    CheckCircle,
    Clock,
    CreditCard,
    MapPin,
    User,
    X,
    AlertCircle,
    Link
} from "lucide-react";

import {
    getApplications,
    issueResidentId,
    anchorResidentRecord
} from "../../services/applicationService";

export default function Applications() {
    const [applications, setApplications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [issuingId, setIssuingId] = useState(null);
    const [anchoringId, setAnchoringId] = useState(null);
    const [search, setSearch] = useState("");
    const [filter, setFilter] = useState("all");
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [selectedApplication, setSelectedApplication] = useState(null);

    useEffect(() => {
        loadApplications();
    }, []);

    async function loadApplications() {
        try {
            setLoading(true);
            setError("");

            const response = await getApplications();

            if (response.data.success) {
                setApplications(response.data.applications || []);
            } else {
                setError("Unable to load applications.");
            }
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Failed to load applications."
            );
        } finally {
            setLoading(false);
        }
    }

    async function handleIssueId(application) {
        const resident = application.resident;

        const residentName = resident
            ? [
                resident.firstName,
                resident.middleName,
                resident.lastName,
                resident.suffix
            ].filter(Boolean).join(" ")
            : "this resident";

        const confirmed = window.confirm(
            `Are you sure you want to issue a Digital Resident ID to ${residentName}?`
        );

        if (!confirmed) return;

        try {
            setIssuingId(application._id);
            setError("");
            setSuccess("");

            const response = await issueResidentId(application._id);

            if (response.data.success) {
                setSuccess(
                    `${response.data.message} Resident ID: ${response.data.resident?.residentId || ""}`
                );

                setSelectedApplication(null);
                await loadApplications();
            } else {
                setError(
                    response.data.message ||
                    "Unable to issue Resident ID."
                );
            }
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Failed to issue Digital Resident ID."
            );
        } finally {
            setIssuingId(null);
        }
    }

    async function handleAnchorResident(application) {
        const resident = application.resident;

        if (!resident?._id) {
            setError("Resident database ID is missing.");
            return;
        }

        if (application.status !== "id_issued") {
            setError(
                "Only residents with issued Digital IDs can be anchored."
            );
            return;
        }

        const residentName = getResidentName(resident);

        const confirmed = window.confirm(
            `Are you sure you want to anchor ${residentName}'s record to Hyperledger Fabric?`
        );

        if (!confirmed) return;

        try {
            setAnchoringId(application._id);
            setError("");
            setSuccess("");

            const response = await anchorResidentRecord(resident._id);

            if (response.data.success) {
                setSuccess(
                    response.data.message ||
                    "Resident record successfully anchored to Hyperledger Fabric."
                );
            } else {
                setError(
                    response.data.message ||
                    "Unable to anchor resident record."
                );
            }
        } catch (err) {
            console.error("ANCHOR ERROR:", err);

            setError(
                err.response?.data?.message ||
                err.message ||
                "Failed to anchor resident record to Hyperledger Fabric."
            );
        } finally {
            setAnchoringId(null);
        }
    }

    const filteredApplications = useMemo(() => {
        return applications.filter((application) => {
            const resident = application.resident || {};

            const fullName = [
                resident.firstName,
                resident.middleName,
                resident.lastName,
                resident.suffix
            ].filter(Boolean).join(" ");

            const keyword = search.toLowerCase();

            const matchesSearch =
                fullName.toLowerCase().includes(keyword) ||
                (resident.user?.email || "")
                    .toLowerCase()
                    .includes(keyword) ||
                (resident.residentId || "")
                    .toLowerCase()
                    .includes(keyword);

            const matchesFilter =
                filter === "all" ||
                application.status === filter;

            return matchesSearch && matchesFilter;
        });
    }, [applications, search, filter]);

    const approvedCount = applications.filter(
        (item) => item.status === "approved"
    ).length;

    const issuedCount = applications.filter(
        (item) => item.status === "id_issued"
    ).length;

    const pendingCount = applications.filter(
        (item) =>
            ["submitted", "barangay_review"].includes(item.status)
    ).length;

    function getStatusLabel(status) {
        const labels = {
            submitted: "Submitted",
            barangay_review: "Under Barangay Review",
            approved: "Approved",
            rejected: "Rejected",
            returned: "Returned",
            id_issued: "ID Issued"
        };

        return labels[status] || status;
    }

    function getResidentName(resident) {
        if (!resident) return "Unknown Resident";

        return [
            resident.firstName,
            resident.middleName,
            resident.lastName,
            resident.suffix
        ].filter(Boolean).join(" ") || "Unknown Resident";
    }

    return (
        <div className="admin-applications">
            <div className="page-heading">
                <div>
                    <h1>Applications</h1>
                    <p>
                        Review Barangay-approved applications and issue
                        Digital Resident IDs.
                    </p>
                </div>

                <button
                    className="refresh-button"
                    onClick={loadApplications}
                    disabled={loading}
                >
                    <RefreshCw size={16} />
                    Refresh
                </button>
            </div>

            <div className="application-stat-grid">
                <div className="application-stat">
                    <span>All Applications</span>
                    <strong>{applications.length}</strong>
                    <FileText size={20} />
                </div>

                <div className="application-stat">
                    <span>Pending Review</span>
                    <strong>{pendingCount}</strong>
                    <Clock size={20} />
                </div>

                <div className="application-stat">
                    <span>Ready for ID Issuance</span>
                    <strong>{approvedCount}</strong>
                    <CheckCircle size={20} />
                </div>

                <div className="application-stat">
                    <span>IDs Issued</span>
                    <strong>{issuedCount}</strong>
                    <CreditCard size={20} />
                </div>
            </div>

            {error && (
                <div className="alert alert-error">
                    <AlertCircle size={18} />
                    {error}
                </div>
            )}

            {success && (
                <div className="alert alert-success">
                    <CheckCircle size={18} />
                    {success}
                    <button onClick={() => setSuccess("")}>
                        <X size={16} />
                    </button>
                </div>
            )}

            <div className="application-toolbar">
                <div className="application-search">
                    <Search size={18} />
                    <input
                        type="text"
                        placeholder="Search resident name, email, or ID..."
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                    />
                </div>

                <select
                    value={filter}
                    onChange={(event) => setFilter(event.target.value)}
                >
                    <option value="all">All Applications</option>
                    <option value="submitted">Submitted</option>
                    <option value="barangay_review">Under Review</option>
                    <option value="approved">Approved</option>
                    <option value="id_issued">ID Issued</option>
                    <option value="rejected">Rejected</option>
                    <option value="returned">Returned</option>
                </select>
            </div>

            <div className="application-table-container">
                {loading ? (
                    <div className="application-empty">
                        Loading applications...
                    </div>
                ) : filteredApplications.length === 0 ? (
                    <div className="application-empty">
                        <FileText size={36} />
                        <strong>No applications found</strong>
                        <span>
                            Applications matching your search will appear here.
                        </span>
                    </div>
                ) : (
                    <div className="table-responsive">
                        <table className="application-table">
                            <thead>
                                <tr>
                                    <th>Resident</th>
                                    <th>Barangay</th>
                                    <th>Application Type</th>
                                    <th>Date Submitted</th>
                                    <th>Status</th>
                                    <th>Action</th>
                                </tr>
                            </thead>

                            <tbody>
                                {filteredApplications.map((application) => {
                                    const resident = application.resident || {};

                                    return (
                                        <tr key={application._id}>
                                            <td>
                                                <strong>
                                                    {getResidentName(resident)}
                                                </strong>
                                                <small>
                                                    {resident.user?.email || "No email"}
                                                </small>
                                            </td>

                                            <td>
                                                {resident.address?.barangay || "Not specified"}
                                            </td>

                                            <td>
                                                {String(application.applicationType || "")
                                                    .replaceAll("_", " ")}
                                            </td>

                                            <td>
                                                {application.createdAt
                                                    ? new Date(application.createdAt)
                                                        .toLocaleDateString()
                                                    : "—"}
                                            </td>

                                            <td>
                                                <span className={`application-status ${application.status}`}>
                                                    {getStatusLabel(application.status)}
                                                </span>
                                            </td>

                                            <td>
                                                <div className="application-actions">
                                                    <button
                                                        className="view-button"
                                                        onClick={() =>
                                                            setSelectedApplication(application)
                                                        }
                                                    >
                                                        View
                                                    </button>

                                                    {application.status === "approved" && (
                                                        <button
                                                            className="issue-button"
                                                            onClick={() => handleIssueId(application)}
                                                            disabled={issuingId === application._id}
                                                        >
                                                            <CreditCard size={15} />
                                                            {issuingId === application._id
                                                                ? "Issuing..."
                                                                : "Issue ID"}
                                                        </button>
                                                    )}

                                                    {application.status === "id_issued" && (
                                                        <>
                                                            <span className="issued-label">
                                                                <CheckCircle size={15} />
                                                                Issued
                                                            </span>

                                                            <button
                                                                type="button"
                                                                className="anchor-button"
                                                                title="Anchor resident record to Hyperledger Fabric"
                                                                onClick={() => {
                                                                    alert("Anchor button clicked!");
                                                                    handleAnchorResident(application);
                                                                }}
                                                                disabled={anchoringId === application._id}
                                                            >
                                                                <Link size={13} />
                                                                {anchoringId === application._id
                                                                    ? "Anchoring..."
                                                                    : "Anchor"}
                                                            </button>
                                                        </>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {selectedApplication && (
                <div
                    className="application-modal-backdrop"
                    onClick={() => setSelectedApplication(null)}
                >
                    <div
                        className="application-modal"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className="application-modal-header">
                            <div>
                                <h2>Application Details</h2>
                                <p>Resident application information</p>
                            </div>

                            <button
                                onClick={() => setSelectedApplication(null)}
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <div className="application-modal-content">
                            <div className="detail-section">
                                <h3>
                                    <User size={17} />
                                    Resident Information
                                </h3>

                                <p>
                                    <strong>Name:</strong>{" "}
                                    {getResidentName(selectedApplication.resident)}
                                </p>

                                <p>
                                    <strong>Email:</strong>{" "}
                                    {selectedApplication.resident?.user?.email || "—"}
                                </p>

                                <p>
                                    <strong>Resident ID:</strong>{" "}
                                    {selectedApplication.resident?.residentId || "Not yet issued"}
                                </p>
                            </div>

                            <div className="detail-section">
                                <h3>
                                    <MapPin size={17} />
                                    Address
                                </h3>

                                <p>
                                    <strong>Barangay:</strong>{" "}
                                    {selectedApplication.resident?.address?.barangay || "—"}
                                </p>

                                <p>
                                    <strong>Municipality:</strong>{" "}
                                    {selectedApplication.resident?.address?.municipality || "—"}
                                </p>
                            </div>

                            <div className="detail-section">
                                <h3>
                                    <FileText size={17} />
                                    Application Information
                                </h3>

                                <p>
                                    <strong>Type:</strong>{" "}
                                    {selectedApplication.applicationType?.replaceAll("_", " ")}
                                </p>

                                <p>
                                    <strong>Status:</strong>{" "}
                                    {getStatusLabel(selectedApplication.status)}
                                </p>

                                <p>
                                    <strong>Remarks:</strong>{" "}
                                    {selectedApplication.remarks || "No remarks"}
                                </p>
                            </div>

                            {selectedApplication.status === "approved" && (
                                <button
                                    className="issue-button modal-issue-button"
                                    onClick={() => handleIssueId(selectedApplication)}
                                    disabled={issuingId === selectedApplication._id}
                                >
                                    <CreditCard size={17} />
                                    {issuingId === selectedApplication._id
                                        ? "Issuing..."
                                        : "Issue Digital Resident ID"}
                                </button>
                            )}

                            {selectedApplication.status === "id_issued" && (
                                <button
                                    type="button"
                                    className="anchor-button modal-anchor-button"
                                    onClick={() => {
                                        alert("Modal anchor button clicked!");
                                        handleAnchorResident(selectedApplication);
                                    }}
                                    disabled={anchoringId === selectedApplication._id}
                                >
                                    <Link size={14} />
                                    {anchoringId === selectedApplication._id
                                        ? "Anchoring..."
                                        : "Anchor to Blockchain"}
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            )}

            <style>{`
                .anchor-button {
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    gap: 5px;
                    padding: 5px 9px;
                    font-size: 11px;
                    font-weight: 600;
                    line-height: 1.2;
                    border: 1px solid #333;
                    border-radius: 5px;
                    background: #fff;
                    color: #222;
                    cursor: pointer;
                    white-space: nowrap;
                    transition: background 0.2s, color 0.2s;
                }

                .anchor-button:hover:not(:disabled) {
                    background: #222;
                    color: #fff;
                }

                .anchor-button:disabled {
                    opacity: 0.55;
                    cursor: not-allowed;
                }

                .modal-anchor-button {
                    margin-top: 12px;
                    padding: 8px 12px;
                    font-size: 12px;
                }
            `}</style>
        </div>
    );
}
