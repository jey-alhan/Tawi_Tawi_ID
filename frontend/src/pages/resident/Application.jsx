
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    CheckCircle,
    CreditCard,
    RefreshCw,
    ShieldCheck
} from "lucide-react";

import {
    submitApplication,
    getApplications
} from "../../services/applicationService";

import {
    createResidentProfile,
    getMyResidentProfile
} from "../../services/residentService";

import PageHeader from "../../components/PageHeader";

const initialForm = {
    firstName: "",
    middleName: "",
    lastName: "",
    suffix: "",
    birthDate: "",
    sex: "",
    contactNumber: "",
    houseStreet: "",
    barangay: "",
    municipality: "",
    province: "Tawi-Tawi"
};

export default function Application() {
    const navigate = useNavigate();

    const [form, setForm] = useState(initialForm);
    const [applicationType, setApplicationType] =
        useState("new_registration");

    const [loading, setLoading] = useState(false);
    const [checking, setChecking] = useState(true);
    const [idIssued, setIdIssued] = useState(false);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    useEffect(() => {
        checkApplicationStatus();
    }, []);

    async function checkApplicationStatus() {
        try {
            setChecking(true);
            setError("");

            const response = await getApplications();

            if (response.data.success) {
                const issuedApplication =
                    (response.data.applications || []).find(
                        (application) =>
                            application.status === "id_issued"
                    );

                setIdIssued(!!issuedApplication);
            }
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to check your application status."
            );
        } finally {
            setChecking(false);
        }
    }

    function handleChange(event) {
        const { name, value } = event.target;

        setForm((previous) => ({
            ...previous,
            [name]: value
        }));
    }

    async function handleSubmit(event) {
        event.preventDefault();

        setError("");
        setSuccess("");
        setLoading(true);

        try {
            let residentExists = true;

            // STEP 1: Check resident profile.
            try {
                await getMyResidentProfile();
            } catch (err) {
                if (err.response?.status === 404) {
                    residentExists = false;
                } else {
                    throw err;
                }
            }

            // STEP 2: Create profile if necessary.
            if (!residentExists) {
                if (applicationType !== "new_registration") {
                    throw new Error(
                        "You need an existing resident profile before requesting an information update or ID replacement. Please select New Resident Registration."
                    );
                }

                const residentData = {
                    firstName: form.firstName.trim(),
                    middleName: form.middleName.trim(),
                    lastName: form.lastName.trim(),
                    suffix: form.suffix.trim(),
                    birthDate: form.birthDate,
                    sex: form.sex,
                    contactNumber: form.contactNumber.trim(),

                    address: {
                        houseStreet: form.houseStreet.trim(),
                        barangay: form.barangay.trim(),
                        municipality: form.municipality.trim(),
                        province: form.province
                    }
                };

                await createResidentProfile(residentData);
            }

            // STEP 3: Submit application.
            await submitApplication({
                applicationType,
                supportingDocuments: []
            });

            setSuccess(
                "Your resident application was submitted successfully."
            );

        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.message ||
                "Unable to submit your application."
            );
        } finally {
            setLoading(false);
        }
    }

    // CHECKING APPLICATION STATUS
    if (checking) {
        return (
            <div className="resident-application-page">
                <PageHeader
                    eyebrow="RESIDENT SERVICES"
                    title="Resident Application"
                    description="Checking your application status."
                />

                <section className="application-issued-card">
                    <RefreshCw size={30} />
                    <h2>Checking Application Status...</h2>
                    <p>Please wait while we retrieve your records.</p>
                </section>
            </div>
        );
    }

    // ID ALREADY ISSUED - HIDE APPLICATION FORM
    if (idIssued) {
        return (
            <div className="resident-application-page">
                <PageHeader
                    eyebrow="RESIDENT SERVICES"
                    title="Application Completed"
                    description="Your resident registration process has been completed."
                />

                <section className="application-issued-card">
                    <div className="application-issued-icon">
                        <ShieldCheck size={36} />
                    </div>

                    <h2>Your Digital Resident ID Has Been Issued!</h2>

                    <p>
                        Congratulations! Your application has been approved
                        by your Barangay Officer, and your Digital Resident
                        ID has been issued by the Super Admin.
                    </p>

                    <div className="application-issued-status">
                        <CheckCircle size={18} />
                        <span>Application Completed</span>
                    </div>

                    <button
                        type="button"
                        className="button button-dark"
                        onClick={() => navigate("/resident/id")}
                    >
                        <CreditCard size={18} />
                        View My Digital Resident ID
                    </button>

                    <small>
                        Your application form is no longer available because
                        your Digital Resident ID has already been issued.
                    </small>
                </section>
            </div>
        );
    }

    return (
        <div className="resident-application-page">
            <PageHeader
                eyebrow="RESIDENT SERVICES"
                title="Resident Application"
                description="Complete the form below to apply for your TAWI-ID."
            />

            <div className="application-notice">
                <strong>Before you begin</strong>
                <p>
                    Provide accurate information. Your application
                    will undergo Barangay Officer verification.
                    After approval, the Super Admin will issue
                    your Digital Resident ID.
                </p>
            </div>

            {error && (
                <div className="alert alert-error">
                    {error}
                    <button
                        type="button"
                        onClick={checkApplicationStatus}
                    >
                        Check Again
                    </button>
                </div>
            )}

            {success && (
                <div className="alert alert-success">
                    <p>{success}</p>

                    <button
                        type="button"
                        onClick={() =>
                            navigate("/resident/application-status")
                        }
                    >
                        View Application Status
                    </button>
                </div>
            )}

            <form
                className="resident-form"
                onSubmit={handleSubmit}
            >
                <section className="form-section">
                    <div className="form-section-heading">
                        <span>01</span>
                        <div>
                            <h2>Application Information</h2>
                            <p>Select the type of application.</p>
                        </div>
                    </div>

                    <label htmlFor="applicationType">
                        Application type
                    </label>

                    <select
                        id="applicationType"
                        value={applicationType}
                        onChange={(event) =>
                            setApplicationType(event.target.value)
                        }
                        disabled={loading || !!success}
                    >
                        <option value="new_registration">
                            New Resident Registration
                        </option>
                        <option value="information_update">
                            Information Update
                        </option>
                        <option value="replacement">
                            ID Replacement
                        </option>
                    </select>
                </section>

                <section className="form-section">
                    <div className="form-section-heading">
                        <span>02</span>
                        <div>
                            <h2>Personal Information</h2>
                            <p>Enter your personal information.</p>
                        </div>
                    </div>

                    <div className="resident-form-grid">
                        <div className="form-field">
                            <label htmlFor="firstName">First Name *</label>
                            <input
                                id="firstName"
                                name="firstName"
                                value={form.firstName}
                                onChange={handleChange}
                                required
                                disabled={loading || !!success}
                            />
                        </div>

                        <div className="form-field">
                            <label htmlFor="middleName">Middle Name</label>
                            <input
                                id="middleName"
                                name="middleName"
                                value={form.middleName}
                                onChange={handleChange}
                                disabled={loading || !!success}
                            />
                        </div>

                        <div className="form-field">
                            <label htmlFor="lastName">Last Name *</label>
                            <input
                                id="lastName"
                                name="lastName"
                                value={form.lastName}
                                onChange={handleChange}
                                required
                                disabled={loading || !!success}
                            />
                        </div>

                        <div className="form-field">
                            <label htmlFor="suffix">Suffix</label>
                            <input
                                id="suffix"
                                name="suffix"
                                value={form.suffix}
                                onChange={handleChange}
                                placeholder="Jr., Sr., III"
                                disabled={loading || !!success}
                            />
                        </div>

                        <div className="form-field">
                            <label htmlFor="birthDate">Date of Birth *</label>
                            <input
                                id="birthDate"
                                type="date"
                                name="birthDate"
                                value={form.birthDate}
                                onChange={handleChange}
                                max={new Date().toISOString().split("T")[0]}
                                required
                                disabled={loading || !!success}
                            />
                        </div>

                        <div className="form-field">
                            <label htmlFor="sex">Sex *</label>
                            <select
                                id="sex"
                                name="sex"
                                value={form.sex}
                                onChange={handleChange}
                                required
                                disabled={loading || !!success}
                            >
                                <option value="">Select</option>
                                <option value="male">Male</option>
                                <option value="female">Female</option>
                                <option value="other">Other</option>
                                <option value="prefer_not_to_say">
                                    Prefer not to say
                                </option>
                            </select>
                        </div>

                        <div className="form-field full-field">
                            <label htmlFor="contactNumber">
                                Contact Number
                            </label>
                            <input
                                id="contactNumber"
                                type="tel"
                                name="contactNumber"
                                value={form.contactNumber}
                                onChange={handleChange}
                                placeholder="09XXXXXXXXX"
                                disabled={loading || !!success}
                            />
                        </div>
                    </div>
                </section>

                <section className="form-section">
                    <div className="form-section-heading">
                        <span>03</span>
                        <div>
                            <h2>Residential Address</h2>
                            <p>Provide your current residential location.</p>
                        </div>
                    </div>

                    <div className="resident-form-grid">
                        <div className="form-field full-field">
                            <label htmlFor="houseStreet">
                                House Number / Street / Purok *
                            </label>
                            <input
                                id="houseStreet"
                                name="houseStreet"
                                value={form.houseStreet}
                                onChange={handleChange}
                                required
                                disabled={loading || !!success}
                            />
                        </div>

                        <div className="form-field">
                            <label htmlFor="barangay">Barangay *</label>
                            <input
                                id="barangay"
                                name="barangay"
                                value={form.barangay}
                                onChange={handleChange}
                                required
                                disabled={loading || !!success}
                            />
                        </div>

                        <div className="form-field">
                            <label htmlFor="municipality">Municipality *</label>
                            <input
                                id="municipality"
                                name="municipality"
                                value={form.municipality}
                                onChange={handleChange}
                                required
                                disabled={loading || !!success}
                            />
                        </div>

                        <div className="form-field full-field">
                            <label htmlFor="province">Province</label>
                            <input
                                id="province"
                                name="province"
                                value={form.province}
                                readOnly
                            />
                        </div>
                    </div>
                </section>

                <div className="application-consent">
                    <p>
                        By submitting this application, I confirm
                        that the information I provided is accurate
                        to the best of my knowledge.
                    </p>
                </div>

                <button
                    type="submit"
                    className="button button-dark button-full"
                    disabled={loading || !!success}
                >
                    {loading
                        ? "Submitting application..."
                        : "Submit Resident Application"}
                </button>
            </form>
        </div>
    );
}
