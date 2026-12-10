
import { useCallback, useEffect, useState } from "react";

import PageHeader from "../../components/PageHeader";

import {
    getBarangays,
    createBarangay,
    updateBarangay,
    updateBarangayStatus,
    deleteBarangay,
    createBarangayOfficer,
    updateBarangayOfficer,
    reassignBarangayOfficer
} from "../../services/adminService";

const emptyBarangay = {
    name: "",
    municipality: ""
};

const emptyOfficer = {
    name: "",
    email: "",
    password: ""
};

export default function Barangays() {
    const [barangays, setBarangays] = useState([]);
    const [search, setSearch] = useState("");

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    const [showBarangayForm, setShowBarangayForm] = useState(false);
    const [editingBarangay, setEditingBarangay] = useState(null);
    const [barangayForm, setBarangayForm] = useState(emptyBarangay);

    const [officerBarangay, setOfficerBarangay] = useState(null);
    const [officerForm, setOfficerForm] = useState(emptyOfficer);
    const [editingOfficer, setEditingOfficer] = useState(false);

    // Officer reassignment
    const [reassigningOfficer, setReassigningOfficer] = useState(null);
    const [targetBarangayId, setTargetBarangayId] = useState("");

    const loadBarangays = useCallback(async () => {
        try {
            const response = await getBarangays({ search });

            if (response.data.success) {
                setBarangays(response.data.barangays || []);
                setError("");
            }
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load barangay records."
            );
        } finally {
            setLoading(false);
        }
    }, [search]);

    useEffect(() => {
        setLoading(true);
        loadBarangays();

        const interval = setInterval(loadBarangays, 10000);

        return () => clearInterval(interval);
    }, [loadBarangays]);

    // ==========================================
    // BARANGAY FORM
    // ==========================================

    const resetBarangayForm = () => {
        setBarangayForm(emptyBarangay);
        setEditingBarangay(null);
        setShowBarangayForm(false);
    };

    const openCreateBarangay = () => {
        resetBarangayForm();
        setError("");
        setMessage("");
        setShowBarangayForm(true);
    };

    const openEditBarangay = (barangay) => {
        setEditingBarangay(barangay);

        setBarangayForm({
            name: barangay.name,
            municipality: barangay.municipality
        });

        setShowBarangayForm(true);
        setError("");
        setMessage("");
    };

    const handleBarangaySubmit = async (e) => {
        e.preventDefault();

        setSaving(true);
        setError("");
        setMessage("");

        try {
            if (editingBarangay) {
                await updateBarangay(
                    editingBarangay._id,
                    barangayForm
                );

                setMessage("Barangay updated successfully.");
            } else {
                await createBarangay(barangayForm);

                setMessage("Barangay created successfully.");
            }

            resetBarangayForm();
            await loadBarangays();

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to save barangay."
            );
        } finally {
            setSaving(false);
        }
    };

    // ==========================================
    // OFFICER ACCOUNT FORM
    // ==========================================

    const openCreateOfficer = (barangay) => {
        setOfficerBarangay(barangay);
        setOfficerForm(emptyOfficer);
        setEditingOfficer(false);
        setError("");
        setMessage("");
    };

    const openEditOfficer = (barangay) => {
        setOfficerBarangay(barangay);

        setOfficerForm({
            name: barangay.officer.name,
            email: barangay.officer.email,
            password: ""
        });

        setEditingOfficer(true);
        setError("");
        setMessage("");
    };

    const handleOfficerSubmit = async (e) => {
        e.preventDefault();

        setSaving(true);
        setError("");
        setMessage("");

        try {
            const data = { ...officerForm };

            if (editingOfficer && !data.password) {
                delete data.password;
            }

            if (editingOfficer) {
                await updateBarangayOfficer(
                    officerBarangay._id,
                    data
                );

                setMessage("Officer account updated successfully.");
            } else {
                await createBarangayOfficer(
                    officerBarangay._id,
                    data
                );

                setMessage("Officer account created successfully.");
            }

            setOfficerBarangay(null);
            setOfficerForm(emptyOfficer);

            await loadBarangays();

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to save officer account."
            );
        } finally {
            setSaving(false);
        }
    };

    // ==========================================
    // REASSIGN OFFICER
    // ==========================================

    const openReassignOfficer = (barangay) => {
        if (!barangay.officer) return;

        setReassigningOfficer({
            ...barangay.officer,
            currentBarangay: barangay
        });

        setTargetBarangayId("");
        setError("");
        setMessage("");
    };

    const closeReassignOfficer = () => {
        setReassigningOfficer(null);
        setTargetBarangayId("");
    };

    const handleReassignOfficer = async (e) => {
        e.preventDefault();

        if (!reassigningOfficer || !targetBarangayId) {
            setError("Please select a destination barangay.");
            return;
        }

        const targetBarangay = barangays.find(
            (barangay) => barangay._id === targetBarangayId
        );

        if (!targetBarangay) {
            setError("Selected barangay was not found.");
            return;
        }

        const confirmed = window.confirm(
            `Reassign ${reassigningOfficer.name} from ` +
            `${reassigningOfficer.currentBarangay.name} to ` +
            `${targetBarangay.name}?`
        );

        if (!confirmed) return;

        setSaving(true);
        setError("");
        setMessage("");

        try {
            await reassignBarangayOfficer(
                reassigningOfficer._id,
                targetBarangayId
            );

            setMessage(
                `${reassigningOfficer.name} has been reassigned to ${targetBarangay.name}.`
            );

            closeReassignOfficer();
            await loadBarangays();

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to reassign Barangay Officer."
            );
        } finally {
            setSaving(false);
        }
    };

    // ==========================================
    // OFFICER STATUS
    // ==========================================

    const handleOfficerStatus = async (barangay) => {
        const officer = barangay.officer;

        if (!officer) return;

        const action = officer.isActive ? "deactivate" : "activate";

        if (!window.confirm(
            `Do you want to ${action} this officer account?`
        )) {
            return;
        }

        try {
            await updateBarangayOfficer(barangay._id, {
                isActive: !officer.isActive
            });

            setMessage(`Officer account ${action}d successfully.`);
            setError("");

            await loadBarangays();

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to update officer account."
            );
        }
    };

    // ==========================================
    // BARANGAY STATUS
    // ==========================================

    const handleBarangayStatus = async (barangay) => {
        const action = barangay.isActive ? "deactivate" : "activate";

        if (!window.confirm(
            `Do you want to ${action} ${barangay.name}?`
        )) {
            return;
        }

        try {
            await updateBarangayStatus(
                barangay._id,
                !barangay.isActive
            );

            setMessage(`Barangay ${action}d successfully.`);
            setError("");

            await loadBarangays();

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to update barangay."
            );
        }
    };

    // ==========================================
    // DELETE / DEACTIVATE BARANGAY
    // ==========================================

    const handleDeleteBarangay = async (barangay) => {
        if (!window.confirm(
            `Deactivate ${barangay.name} and its assigned officer account?`
        )) {
            return;
        }

        try {
            await deleteBarangay(barangay._id);

            setMessage(
                "Barangay and assigned officer account deactivated."
            );

            setError("");
            await loadBarangays();

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to deactivate barangay."
            );
        }
    };

    // ==========================================
    // RENDER
    // ==========================================

    return (
        <>
            <PageHeader
                title="Barangay Management"
                description="Manage barangay records and their assigned Barangay Officer accounts."
            />

            <section className="content-panel">

                <div className="barangay-toolbar">
                    <input
                        type="search"
                        placeholder="Search barangay or municipality..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />

                    <button onClick={openCreateBarangay}>
                        Add Barangay
                    </button>
                </div>

                {error && (
                    <div className="users-error">
                        {error}
                    </div>
                )}

                {message && (
                    <div className="barangay-success">
                        {message}
                    </div>
                )}

                {/* CREATE / EDIT BARANGAY */}

                {showBarangayForm && (
                    <form
                        className="barangay-form"
                        onSubmit={handleBarangaySubmit}
                    >
                        <h3>
                            {editingBarangay
                                ? "Edit Barangay"
                                : "Create Barangay"}
                        </h3>

                        <label>
                            Barangay Name

                            <input
                                value={barangayForm.name}
                                onChange={(e) => setBarangayForm({
                                    ...barangayForm,
                                    name: e.target.value
                                })}
                                required
                            />
                        </label>

                        <label>
                            Municipality

                            <input
                                value={barangayForm.municipality}
                                onChange={(e) => setBarangayForm({
                                    ...barangayForm,
                                    municipality: e.target.value
                                })}
                                required
                            />
                        </label>

                        <div className="barangay-form-actions">
                            <button disabled={saving}>
                                {saving ? "Saving..." : "Save Barangay"}
                            </button>

                            <button
                                type="button"
                                className="secondary-button"
                                onClick={resetBarangayForm}
                            >
                                Cancel
                            </button>
                        </div>
                    </form>
                )}

                {/* CREATE / EDIT OFFICER */}

                {officerBarangay && (
                    <form
                        className="barangay-form"
                        onSubmit={handleOfficerSubmit}
                    >
                        <h3>
                            {editingOfficer
                                ? "Edit Barangay Officer"
                                : "Create Barangay Officer Account"}
                        </h3>

                        <p>
                            Assigned Barangay:{" "}
                            <strong>{officerBarangay.name}</strong>
                        </p>

                        <label>
                            Officer Full Name

                            <input
                                value={officerForm.name}
                                onChange={(e) => setOfficerForm({
                                    ...officerForm,
                                    name: e.target.value
                                })}
                                required
                            />
                        </label>

                        <label>
                            Email Address

                            <input
                                type="email"
                                value={officerForm.email}
                                onChange={(e) => setOfficerForm({
                                    ...officerForm,
                                    email: e.target.value
                                })}
                                required
                            />
                        </label>

                        <label>
                            {editingOfficer
                                ? "New Password (leave blank to keep current password)"
                                : "Temporary Password"}

                            <input
                                type="password"
                                value={officerForm.password}
                                onChange={(e) => setOfficerForm({
                                    ...officerForm,
                                    password: e.target.value
                                })}
                                minLength={8}
                                required={!editingOfficer}
                                autoComplete="new-password"
                            />
                        </label>

                        <div className="barangay-form-actions">
                            <button disabled={saving}>
                                {saving ? "Saving..." : "Save Officer Account"}
                            </button>

                            <button
                                type="button"
                                className="secondary-button"
                                onClick={() => setOfficerBarangay(null)}
                            >
                                Cancel
                            </button>
                        </div>
                    </form>
                )}

                {/* REASSIGN OFFICER */}

                {reassigningOfficer && (
                    <form
                        className="barangay-form"
                        onSubmit={handleReassignOfficer}
                    >
                        <h3>Reassign Barangay Officer</h3>

                        <p>
                            Officer:{" "}
                            <strong>{reassigningOfficer.name}</strong>
                        </p>

                        <p>
                            Current Barangay:{" "}
                            <strong>
                                {reassigningOfficer.currentBarangay.name}
                            </strong>
                        </p>

                        <label>
                            New Barangay Assignment

                            <select
                                value={targetBarangayId}
                                onChange={(e) =>
                                    setTargetBarangayId(e.target.value)
                                }
                                required
                            >
                                <option value="">
                                    Select destination barangay
                                </option>

                                {barangays
                                    .filter((barangay) =>
                                        barangay.isActive &&
                                        barangay._id !==
                                            reassigningOfficer.currentBarangay._id &&
                                        !barangay.officer
                                    )
                                    .map((barangay) => (
                                        <option
                                            key={barangay._id}
                                            value={barangay._id}
                                        >
                                            {barangay.name} — {barangay.municipality}
                                        </option>
                                    ))}
                            </select>
                        </label>

                        <p className="users-message">
                            Only active barangays without an assigned officer
                            are available.
                        </p>

                        <div className="barangay-form-actions">
                            <button
                                type="submit"
                                disabled={saving || !targetBarangayId}
                            >
                                {saving ? "Reassigning..." : "Confirm Reassignment"}
                            </button>

                            <button
                                type="button"
                                className="secondary-button"
                                onClick={closeReassignOfficer}
                                disabled={saving}
                            >
                                Cancel
                            </button>
                        </div>
                    </form>
                )}

                {/* SUMMARY */}

                <div className="barangay-summary">
                    <strong>{barangays.length}</strong>
                    <span>Barangay records</span>
                </div>

                {/* BARANGAY TABLE */}

                {loading ? (
                    <p className="users-message">
                        Loading barangays...
                    </p>
                ) : barangays.length === 0 ? (
                    <p className="users-message">
                        No barangay records found.
                    </p>
                ) : (
                    <div className="users-table-wrapper">
                        <table className="users-table">
                            <thead>
                                <tr>
                                    <th>Barangay</th>
                                    <th>Municipality</th>
                                    <th>Officer Account</th>
                                    <th>Status</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>

                            <tbody>
                                {barangays.map((barangay) => (
                                    <tr key={barangay._id}>
                                        <td>
                                            <strong>{barangay.name}</strong>
                                            <br />
                                            <small>{barangay.code}</small>
                                        </td>

                                        <td>{barangay.municipality}</td>

                                        <td>
                                            {barangay.officer ? (
                                                <>
                                                    <strong>
                                                        {barangay.officer.name}
                                                    </strong>

                                                    <br />

                                                    <small>
                                                        {barangay.officer.email}
                                                    </small>

                                                    <br />

                                                    <span className={`barangay-status ${
                                                        barangay.officer.isActive
                                                            ? "active"
                                                            : "inactive"
                                                    }`}>
                                                        {barangay.officer.isActive
                                                            ? "Account Active"
                                                            : "Account Inactive"}
                                                    </span>
                                                </>
                                            ) : (
                                                <span className="barangay-status inactive">
                                                    No Officer Assigned
                                                </span>
                                            )}
                                        </td>

                                        <td>
                                            <span className={`barangay-status ${
                                                barangay.isActive
                                                    ? "active"
                                                    : "inactive"
                                            }`}>
                                                {barangay.isActive
                                                    ? "Active"
                                                    : "Inactive"}
                                            </span>
                                        </td>

                                        <td>
                                            <div className="barangay-actions">
                                                <button
                                                    onClick={() =>
                                                        openEditBarangay(barangay)
                                                    }
                                                >
                                                    Edit
                                                </button>

                                                {barangay.officer ? (
                                                    <>
                                                        <button
                                                            onClick={() =>
                                                                openEditOfficer(barangay)
                                                            }
                                                        >
                                                            Edit Officer
                                                        </button>

                                                        <button
                                                            onClick={() =>
                                                                openReassignOfficer(barangay)
                                                            }
                                                        >
                                                            Reassign Officer
                                                        </button>

                                                        <button
                                                            className="secondary-button"
                                                            onClick={() =>
                                                                handleOfficerStatus(barangay)
                                                            }
                                                        >
                                                            {barangay.officer.isActive
                                                                ? "Disable Officer"
                                                                : "Enable Officer"}
                                                        </button>
                                                    </>
                                                ) : (
                                                    <button
                                                        disabled={!barangay.isActive}
                                                        onClick={() =>
                                                            openCreateOfficer(barangay)
                                                        }
                                                    >
                                                        Create Officer
                                                    </button>
                                                )}

                                                <button
                                                    className="secondary-button"
                                                    onClick={() =>
                                                        handleBarangayStatus(barangay)
                                                    }
                                                >
                                                    {barangay.isActive
                                                        ? "Deactivate"
                                                        : "Activate"}
                                                </button>

                                                <button
                                                    className="danger-button"
                                                    onClick={() =>
                                                        handleDeleteBarangay(barangay)
                                                    }
                                                >
                                                    Delete
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                <p className="users-last-updated">
                    Automatically refreshes every 10 seconds.
                </p>
            </section>
        </>
    );
}
