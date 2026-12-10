
import { useEffect, useState } from "react";

import {
    CreditCard,
    ShieldCheck,
    User,
    MapPin,
    CalendarDays,
    RefreshCw,
    AlertCircle,
    RotateCw
} from "lucide-react";

import PageHeader from "../../components/PageHeader";
import { getApplications } from "../../services/applicationService";
import { getResidentPhotoUrl } from "../../services/residentService";

export default function DigitalID() {
    const [application, setApplication] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [showBack, setShowBack] = useState(false);

    useEffect(() => {
        loadDigitalID();
    }, []);

    async function loadDigitalID() {
        try {
            setLoading(true);
            setError("");

            const response = await getApplications();

            if (response.data.success) {
                const issuedApplication =
                    (response.data.applications || []).find(
                        (item) => item.status === "id_issued"
                    );

                setApplication(issuedApplication || null);
            } else {
                setError("Unable to retrieve your Digital Resident ID.");
            }
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Failed to connect to the server."
            );
        } finally {
            setLoading(false);
        }
    }

    const resident = application?.resident;

    const fullName = resident
        ? [
            resident.firstName,
            resident.middleName,
            resident.lastName,
            resident.suffix
        ].filter(Boolean).join(" ")
        : "";

    const profilePhoto = getResidentPhotoUrl(resident?.photoPath);

    const address = [
        resident?.address?.houseStreet,
        resident?.address?.barangay,
        resident?.address?.municipality,
        resident?.address?.province
    ].filter(Boolean).join(", ");

    const dateIssued = application?.reviewedAt
        ? new Date(application.reviewedAt).toLocaleDateString()
        : "Issued";

    return (
        <>
            <PageHeader
                title="My Digital Resident ID"
                description="View and flip your official digital resident identification."
            />

            {loading ? (
                <section className="digital-id-placeholder">
                    <RefreshCw size={32} />
                    <h2>Loading your Digital ID...</h2>
                    <p>Please wait while we retrieve your information.</p>
                </section>
            ) : error ? (
                <section className="digital-id-placeholder">
                    <AlertCircle size={35} />
                    <h2>Unable to load Digital ID</h2>
                    <p>{error}</p>

                    <button
                        type="button"
                        className="digital-id-refresh"
                        onClick={loadDigitalID}
                    >
                        <RefreshCw size={16} />
                        Try Again
                    </button>
                </section>
            ) : !application || !resident?.residentId ? (
                <section className="digital-id-placeholder">
                    <CreditCard size={38} />
                    <h2>Digital ID not available yet</h2>

                    <p>
                        Your Digital Resident ID will appear here
                        after your Barangay Officer approves your
                        application and the Super Admin issues your ID.
                    </p>

                    <small>
                        Physical NFC card issuance is optional
                        and may be implemented later.
                    </small>

                    <button
                        type="button"
                        className="digital-id-refresh"
                        onClick={loadDigitalID}
                    >
                        <RefreshCw size={16} />
                        Check for ID
                    </button>
                </section>
            ) : (
                <div className="digital-id-container">

                    <div className="digital-id-issued-message">
                        <ShieldCheck size={20} />
                        <div>
                            <strong>Digital Resident ID Issued</strong>
                            <p>
                                Your resident identification is now available.
                            </p>
                        </div>
                    </div>

                    {/* FLIPPABLE DIGITAL ID */}

                    <div className="digital-id-flip-stage">
                        <div
                            className={`digital-id-flip-inner ${
                                showBack ? "is-flipped" : ""
                            }`}
                        >

                            {/* FRONT SIDE */}

                            <section className="digital-id-card digital-id-card-face digital-id-card-front">

                                <div className="digital-id-card-header">
                                    <div className="digital-id-brand">
                                        <div className="digital-id-logo">
                                            T
                                        </div>

                                        <div>
                                            <strong>TAWI-ID</strong>
                                            <span>
                                                PROVINCIAL RESIDENT IDENTIFICATION
                                            </span>
                                        </div>
                                    </div>

                                    <ShieldCheck size={30} />
                                </div>

                                <div className="digital-id-card-body">

                                    <div className="digital-id-card-label">
                                        DIGITAL RESIDENT IDENTITY
                                    </div>

                                    <div className="digital-id-identity">

                                        <div className="digital-id-photo">
                                            {profilePhoto ? (
                                                <img
                                                    src={profilePhoto}
                                                    alt="Resident profile"
                                                />
                                            ) : (
                                                <User size={42} />
                                            )}
                                        </div>

                                        <div className="digital-id-identity-details">
                                            <div className="digital-id-resident-name">
                                                {fullName || "Resident"}
                                            </div>

                                            <div className="digital-id-number-label">
                                                RESIDENT IDENTIFICATION NUMBER
                                            </div>

                                            <div className="digital-id-number">
                                                {resident.residentId}
                                            </div>
                                        </div>

                                        {/* HOLOGRAPHIC OVERLAY */}

                                        <div
                                            className="digital-id-hologram"
                                            aria-hidden="true"
                                        >
                                            <div className="digital-id-hologram-seal">
                                                <svg
                                                    viewBox="0 0 180 180"
                                                    xmlns="http://www.w3.org/2000/svg"
                                                >
                                                    <circle
                                                        cx="90"
                                                        cy="90"
                                                        r="76"
                                                        fill="none"
                                                        stroke="currentColor"
                                                        strokeWidth="2"
                                                        strokeDasharray="5 4"
                                                    />

                                                    <circle
                                                        cx="90"
                                                        cy="90"
                                                        r="62"
                                                        fill="none"
                                                        stroke="currentColor"
                                                        strokeWidth="3"
                                                    />

                                                    <path
                                                        d="M90 38 L101 69 L134 69 L108 89 L118 121 L90 102 L62 121 L72 89 L46 69 L79 69 Z"
                                                        fill="currentColor"
                                                        opacity=".65"
                                                    />

                                                    <text
                                                        x="90"
                                                        y="96"
                                                        textAnchor="middle"
                                                        fontSize="38"
                                                        fontWeight="900"
                                                        fill="#ffffff"
                                                    >
                                                        T
                                                    </text>

                                                    <path
                                                        d="M28 112 Q58 91 90 112 T152 112"
                                                        fill="none"
                                                        stroke="currentColor"
                                                        strokeWidth="7"
                                                        strokeLinecap="round"
                                                    />
                                                </svg>

                                                <span>TAWI-ID</span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="digital-id-card-details">
                                        <div>
                                            <span>BARANGAY</span>
                                            <strong>
                                                {resident.address?.barangay || "—"}
                                            </strong>
                                        </div>

                                        <div>
                                            <span>MUNICIPALITY</span>
                                            <strong>
                                                {resident.address?.municipality || "—"}
                                            </strong>
                                        </div>
                                    </div>
                                </div>

                                <div className="digital-id-card-footer">
                                    <span>PROVINCIAL GOVERNMENT OF TAWI-TAWI</span>
                                    <span>OFFICIAL DIGITAL ID</span>
                                </div>

                                <div className="digital-id-side-label">
                                    FRONT
                                </div>
                            </section>

                            {/* BACK SIDE */}

                            <section className="digital-id-card digital-id-card-face digital-id-card-back">

                                <div className="digital-id-card-header">
                                    <div className="digital-id-brand">
                                        <div className="digital-id-logo">
                                            T
                                        </div>

                                        <div>
                                            <strong>TAWI-ID</strong>
                                            <span>
                                                PROVINCIAL RESIDENT IDENTIFICATION
                                            </span>
                                        </div>
                                    </div>

                                    <ShieldCheck size={30} />
                                </div>

                                <div className="digital-id-back-body">

                                    <div className="digital-id-card-label">
                                        RESIDENT INFORMATION
                                    </div>

                                    <div className="digital-id-back-number">
                                        <span>RESIDENT IDENTIFICATION NUMBER</span>
                                        <strong>{resident.residentId}</strong>
                                    </div>

                                    <div className="digital-id-back-grid">

                                        <div>
                                            <span>FULL NAME</span>
                                            <strong>{fullName || "—"}</strong>
                                        </div>

                                        <div>
                                            <span>DATE ISSUED</span>
                                            <strong>{dateIssued}</strong>
                                        </div>

                                        <div className="digital-id-back-full">
                                            <span>COMPLETE ADDRESS</span>
                                            <strong>{address || "—"}</strong>
                                        </div>

                                        <div>
                                            <span>BARANGAY</span>
                                            <strong>
                                                {resident.address?.barangay || "—"}
                                            </strong>
                                        </div>

                                        <div>
                                            <span>MUNICIPALITY</span>
                                            <strong>
                                                {resident.address?.municipality || "—"}
                                            </strong>
                                        </div>

                                    </div>

                                    <div className="digital-id-back-notice">
                                        <ShieldCheck size={20} />
                                        <p>
                                            This Digital Resident ID is issued
                                            under the TAWI-ID provincial resident
                                            identification system.
                                        </p>
                                    </div>

                                    <div className="digital-id-back-disclaimer">
                                        This ID is a supplementary local resident
                                        identification document and is not a
                                        replacement for the Philippine National ID.
                                    </div>

                                </div>

                                <div className="digital-id-card-footer">
                                    <span>PROVINCIAL GOVERNMENT OF TAWI-TAWI</span>
                                    <span>BACK SIDE</span>
                                </div>

                                <div className="digital-id-side-label">
                                    BACK
                                </div>
                            </section>

                        </div>
                    </div>

                    {/* FLIP CONTROL */}

                    <button
                        type="button"
                        className="digital-id-flip-button"
                        onClick={() => setShowBack((current) => !current)}
                    >
                        <RotateCw size={18} />
                        {showBack ? "View Front ID" : "Flip ID / View Back"}
                    </button>

                    <div className="digital-id-flip-hint">
                        <CreditCard size={15} />
                        Tap the button to view the other side of your ID.
                    </div>

                    {/* IDENTIFICATION INFORMATION */}

                    <section className="digital-id-information">
                        <h3>Identification Information</h3>

                        <div className="digital-id-info-row">
                            <User size={17} />
                            <div>
                                <span>Full Name</span>
                                <strong>{fullName || "—"}</strong>
                            </div>
                        </div>

                        <div className="digital-id-info-row">
                            <CreditCard size={17} />
                            <div>
                                <span>Resident ID Number</span>
                                <strong>{resident.residentId}</strong>
                            </div>
                        </div>

                        <div className="digital-id-info-row">
                            <MapPin size={17} />
                            <div>
                                <span>Address</span>
                                <strong>{address || "—"}</strong>
                            </div>
                        </div>

                        <div className="digital-id-info-row">
                            <CalendarDays size={17} />
                            <div>
                                <span>Date Issued</span>
                                <strong>{dateIssued}</strong>
                            </div>
                        </div>
                    </section>

                    <div className="digital-id-note">
                        <ShieldCheck size={18} />
                        <p>
                            This is your digital resident identification.
                            Physical NFC card issuance is optional and
                            is not required to use your Digital ID.
                        </p>
                    </div>

                    <button
                        type="button"
                        className="digital-id-refresh"
                        onClick={loadDigitalID}
                    >
                        <RefreshCw size={16} />
                        Refresh Digital ID
                    </button>

                </div>
            )}
        </>
    );
}
