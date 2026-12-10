
import { useEffect, useState } from "react";

import {
    Camera,
    Save,
    UserRound,
    MapPin,
    ShieldCheck,
    LoaderCircle,
    AlertCircle,
    Eye,
    EyeOff
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import PageHeader from "../../components/PageHeader";

import {
    getMyResidentProfile,
    updateMyResidentProfile,
    getResidentPhotoUrl
} from "../../services/residentService";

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
    municipality: "Tawi-Tawi",
    province: "Tawi-Tawi"
};

const formatDateForInput = (date) => {
    if (!date) return "";

    const parsed = new Date(date);

    if (Number.isNaN(parsed.getTime())) return "";

    const localDate = new Date(
        parsed.getTime() -
        parsed.getTimezoneOffset() * 60000
    );

    return localDate.toISOString().slice(0, 10);
};

export default function Profile() {
    const { user } = useAuth();

    const [resident, setResident] = useState(null);
    const [form, setForm] = useState(initialForm);

    const [selectedPhoto, setSelectedPhoto] = useState(null);
    const [photoPreview, setPhotoPreview] = useState("");

    const [showPersonalInfo, setShowPersonalInfo] = useState(false);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    // ==========================================
    // LOAD RESIDENT PROFILE
    // ==========================================

    const loadProfile = async () => {
        try {
            setLoading(true);
            setError("");

            const { data } = await getMyResidentProfile();
            const profile = data.resident;

            setResident(profile);

            setForm({
                firstName: profile.firstName || "",
                middleName: profile.middleName || "",
                lastName: profile.lastName || "",
                suffix: profile.suffix || "",
                birthDate: formatDateForInput(profile.birthDate),
                sex: profile.sex || "",
                contactNumber: profile.contactNumber || "",
                houseStreet: profile.address?.houseStreet || "",
                barangay: profile.address?.barangay || "",
                municipality: profile.address?.municipality || "Tawi-Tawi",
                province: profile.address?.province || "Tawi-Tawi"
            });

        } catch (err) {
            console.error("Profile loading error:", err);

            setError(
                err.response?.data?.message ||
                "Unable to load your resident profile."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadProfile();
    }, []);

    // ==========================================
    // CLEANUP PHOTO PREVIEW
    // ==========================================

    useEffect(() => {
        return () => {
            if (photoPreview) {
                URL.revokeObjectURL(photoPreview);
            }
        };
    }, [photoPreview]);

    // ==========================================
    // FORM HANDLER
    // ==========================================

    const handleChange = (event) => {
        const { name, value } = event.target;

        setForm((previous) => ({
            ...previous,
            [name]: value
        }));
    };

    // ==========================================
    // PHOTO UPLOAD
    // ==========================================

    const handlePhotoChange = (event) => {
        const file = event.target.files?.[0];

        if (!file) return;

        if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
            setError("Please select a JPG, PNG, or WEBP image.");
            event.target.value = "";
            return;
        }

        if (file.size > 3 * 1024 * 1024) {
            setError("Your profile picture must not exceed 3 MB.");
            event.target.value = "";
            return;
        }

        setError("");
        setMessage("");

        setSelectedPhoto(file);
        setPhotoPreview(URL.createObjectURL(file));
    };

    // ==========================================
    // TOGGLE PERSONAL INFORMATION
    // ==========================================

    const togglePersonalInfo = () => {
        setShowPersonalInfo((previous) => !previous);
    };

    // ==========================================
    // SAVE PROFILE
    // ==========================================

    const handleSubmit = async (event) => {
        event.preventDefault();

        try {
            setSaving(true);
            setError("");
            setMessage("");

            const formData = new FormData();

            formData.append("firstName", form.firstName);
            formData.append("middleName", form.middleName);
            formData.append("lastName", form.lastName);
            formData.append("suffix", form.suffix);
            formData.append("birthDate", form.birthDate);
            formData.append("sex", form.sex);
            formData.append("contactNumber", form.contactNumber);

            formData.append(
                "address",
                JSON.stringify({
                    houseStreet: form.houseStreet,
                    barangay: form.barangay,
                    municipality: form.municipality,
                    province: form.province
                })
            );

            if (selectedPhoto) {
                formData.append("photo", selectedPhoto);
            }

            const { data } = await updateMyResidentProfile(formData);

            setResident(data.resident);
            setSelectedPhoto(null);
            setPhotoPreview("");

            setMessage(
                data.message || "Profile updated successfully."
            );

        } catch (err) {
            console.error("Profile update error:", err);

            setError(
                err.response?.data?.message ||
                "Unable to update your profile. Please try again."
            );

        } finally {
            setSaving(false);
        }
    };

    // ==========================================
    // DISPLAY DATA
    // ==========================================

    const currentPhoto =
        photoPreview ||
        getResidentPhotoUrl(resident?.photoPath);

    const fullName = [
        form.firstName,
        form.middleName,
        form.lastName,
        form.suffix
    ].filter(Boolean).join(" ");

    const residentStatus = resident?.status || "pending";

    if (loading) {
        return (
            <div className="profile-loading">
                <LoaderCircle className="profile-spinner" size={25} />
                <p>Loading your profile...</p>
            </div>
        );
    }

    if (!resident) {
        return (
            <>
                <PageHeader
                    eyebrow="MY ACCOUNT"
                    title="My Profile"
                    description="Manage your registered resident information."
                />

                <div className="profile-alert profile-alert-error">
                    <AlertCircle size={18} />
                    <span>
                        {error ||
                            "Resident profile not found. Please complete your resident registration first."}
                    </span>
                </div>
            </>
        );
    }

    return (
        <div className="resident-profile-page">

            <PageHeader
                eyebrow="MY ACCOUNT"
                title="My Profile"
                description="Manage your personal information, profile picture, and residential address."
            />

            {/* ALERT MESSAGES */}

            {error && (
                <div className="profile-alert profile-alert-error">
                    <AlertCircle size={18} />
                    <span>{error}</span>
                </div>
            )}

            {message && (
                <div className="profile-alert profile-alert-success">
                    <ShieldCheck size={18} />
                    <span>{message}</span>
                </div>
            )}

            <form onSubmit={handleSubmit}>

                {/* ==================================
                    PROFILE HEADER
                ================================== */}

                <section className="content-panel profile-main-card">

                    <div className="profile-picture-wrapper">

                        <div className="profile-picture">

                            {currentPhoto ? (
                                <img
                                    src={currentPhoto}
                                    alt="Resident profile"
                                />
                            ) : (
                                <span>
                                    {form.firstName?.[0]?.toUpperCase() || "R"}
                                </span>
                            )}

                        </div>

                        <label
                            htmlFor="profilePhoto"
                            className="profile-photo-button"
                            title="Change profile picture"
                        >
                            <Camera size={16} />
                        </label>

                        <input
                            id="profilePhoto"
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            onChange={handlePhotoChange}
                            hidden
                        />

                    </div>

                    <div className="profile-main-information">

                        <span className="eyebrow">
                            RESIDENT ACCOUNT
                        </span>

                        <h2>
                            {fullName || user?.name || "Resident"}
                        </h2>

                        <p className="muted">
                            {resident.user?.email || user?.email}
                        </p>

                        <span
                            className={`status-badge ${
                                residentStatus === "verified"
                                    ? "status-active"
                                    : "status-pending"
                            }`}
                        >
                            {residentStatus === "verified"
                                ? "Verified Resident"
                                : residentStatus}
                        </span>

                        <small className="profile-photo-hint">
                            JPG, PNG, or WEBP · Maximum 3 MB
                        </small>

                    </div>

                </section>

                {/* ==================================
                    PERSONAL INFORMATION
                ================================== */}

                <section className="content-panel profile-form-panel">

                    <div className="profile-section-title">

                        <div className="profile-section-icon">
                            <UserRound size={19} />
                        </div>

                        <div>
                            <h2>Personal Information</h2>

                            <p>
                                Your personal information is hidden by default.
                            </p>
                        </div>

                    </div>

                    {/* SHOW / HIDE BUTTON */}

                    <button
                        type="button"
                        className="profile-visibility-button"
                        onClick={togglePersonalInfo}
                    >
                        {showPersonalInfo ? (
                            <>
                                <EyeOff size={17} />
                                Hide Personal Information
                            </>
                        ) : (
                            <>
                                <Eye size={17} />
                                View Personal Information
                            </>
                        )}
                    </button>

                    {/* PERSONAL FIELDS */}

                    {showPersonalInfo && (
                        <div className="profile-private-content">

                            <div className="profile-form-grid">

                                <div className="profile-field">
                                    <label>First Name *</label>

                                    <input
                                        name="firstName"
                                        value={form.firstName}
                                        onChange={handleChange}
                                        required
                                    />
                                </div>

                                <div className="profile-field">
                                    <label>Middle Name</label>

                                    <input
                                        name="middleName"
                                        value={form.middleName}
                                        onChange={handleChange}
                                    />
                                </div>

                                <div className="profile-field">
                                    <label>Last Name *</label>

                                    <input
                                        name="lastName"
                                        value={form.lastName}
                                        onChange={handleChange}
                                        required
                                    />
                                </div>

                                <div className="profile-field">
                                    <label>Suffix</label>

                                    <input
                                        name="suffix"
                                        value={form.suffix}
                                        onChange={handleChange}
                                        placeholder="Jr., Sr., III"
                                    />
                                </div>

                                <div className="profile-field">
                                    <label>Date of Birth *</label>

                                    <input
                                        type="date"
                                        name="birthDate"
                                        value={form.birthDate}
                                        onChange={handleChange}
                                        max={new Date().toISOString().slice(0, 10)}
                                        required
                                    />
                                </div>

                                <div className="profile-field">
                                    <label>Sex *</label>

                                    <select
                                        name="sex"
                                        value={form.sex}
                                        onChange={handleChange}
                                        required
                                    >
                                        <option value="">
                                            Select sex
                                        </option>

                                        <option value="male">
                                            Male
                                        </option>

                                        <option value="female">
                                            Female
                                        </option>

                                        <option value="other">
                                            Other
                                        </option>

                                        <option value="prefer_not_to_say">
                                            Prefer not to say
                                        </option>
                                    </select>
                                </div>

                                <div className="profile-field">
                                    <label>Contact Number</label>

                                    <input
                                        type="tel"
                                        name="contactNumber"
                                        value={form.contactNumber}
                                        onChange={handleChange}
                                        placeholder="09XXXXXXXXX"
                                    />
                                </div>

                                <div className="profile-field">
                                    <label>Email Address</label>

                                    <input
                                        type="email"
                                        value={
                                            resident.user?.email ||
                                            user?.email ||
                                            ""
                                        }
                                        readOnly
                                    />

                                    <small>
                                        Managed through your account.
                                    </small>
                                </div>

                            </div>

                        </div>
                    )}

                </section>

                {/* ==================================
                    RESIDENTIAL ADDRESS
                ================================== */}

                <section className="content-panel profile-form-panel">

                    <div className="profile-section-title">

                        <div className="profile-section-icon">
                            <MapPin size={19} />
                        </div>

                        <div>
                            <h2>Residential Address</h2>

                            <p>
                                Your registered residential address.
                            </p>
                        </div>

                    </div>

                    <button
                        type="button"
                        className="profile-visibility-button"
                        onClick={togglePersonalInfo}
                    >
                        {showPersonalInfo ? (
                            <>
                                <EyeOff size={17} />
                                Hide Address
                            </>
                        ) : (
                            <>
                                <Eye size={17} />
                                View Address
                            </>
                        )}
                    </button>

                    {showPersonalInfo && (
                        <div className="profile-private-content">

                            <div className="profile-form-grid">

                                <div className="profile-field profile-field-full">
                                    <label>
                                        House Number / Street *
                                    </label>

                                    <input
                                        name="houseStreet"
                                        value={form.houseStreet}
                                        onChange={handleChange}
                                        required
                                    />
                                </div>

                                <div className="profile-field">
                                    <label>Barangay *</label>

                                    <input
                                        name="barangay"
                                        value={form.barangay}
                                        onChange={handleChange}
                                        required
                                    />
                                </div>

                                <div className="profile-field">
                                    <label>Municipality *</label>

                                    <input
                                        name="municipality"
                                        value={form.municipality}
                                        onChange={handleChange}
                                        required
                                    />
                                </div>

                                <div className="profile-field">
                                    <label>Province</label>

                                    <input
                                        name="province"
                                        value={form.province}
                                        onChange={handleChange}
                                    />
                                </div>

                            </div>

                        </div>
                    )}

                </section>

                {/* ==================================
                    TAWI-ID ACCOUNT INFORMATION
                ================================== */}

                <section className="content-panel profile-form-panel">

                    <div className="profile-section-title">

                        <div className="profile-section-icon">
                            <ShieldCheck size={19} />
                        </div>

                        <div>
                            <h2>TAWI-ID Account Information</h2>

                            <p>
                                Official identification details managed by authorized personnel.
                            </p>
                        </div>

                    </div>

                    <div className="profile-form-grid">

                        <div className="profile-field">
                            <label>Resident ID</label>

                            <input
                                value={
                                    resident.residentId ||
                                    "Not yet issued"
                                }
                                readOnly
                            />
                        </div>

                        <div className="profile-field">
                            <label>Resident Status</label>

                            <input
                                value={residentStatus}
                                readOnly
                            />
                        </div>

                    </div>

                    <p className="profile-readonly-note">
                        Your Resident ID and verification status cannot be changed from your profile.
                    </p>

                </section>

                {/* ==================================
                    SAVE CHANGES
                ================================== */}

                <div className="profile-save-container">

                    <button
                        type="submit"
                        className="profile-save-button"
                        disabled={saving}
                    >
                        {saving ? (
                            <>
                                <LoaderCircle
                                    className="profile-spinner"
                                    size={17}
                                />
                                Saving...
                            </>
                        ) : (
                            <>
                                <Save size={17} />
                                Save Changes
                            </>
                        )}
                    </button>

                </div>

            </form>

        </div>
    );
}
