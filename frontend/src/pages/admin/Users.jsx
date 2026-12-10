
import { useCallback, useEffect, useState } from "react";

import PageHeader from "../../components/PageHeader";

import {
    getUsers,
    getBarangays,
    createUser,
    updateUser,
    updateUserStatus,
    deleteUser
} from "../../services/adminService";

const emptyForm = {
    name: "",
    email: "",
    password: "",
    role: "resident",
    barangayId: ""
};

export default function Users() {
    const [users, setUsers] = useState([]);
    const [barangays, setBarangays] = useState([]);

    const [search, setSearch] = useState("");
    const [role, setRole] = useState("all");
    const [status, setStatus] = useState("all");

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [error, setError] = useState("");
    const [message, setMessage] = useState("");
    const [lastUpdated, setLastUpdated] = useState(null);

    const [showForm, setShowForm] = useState(false);
    const [editingUser, setEditingUser] = useState(null);
    const [form, setForm] = useState(emptyForm);

    const loadUsers = useCallback(async () => {
        try {
            const response = await getUsers({
                search,
                role,
                status
            });

            if (response.data.success) {
                setUsers(response.data.users || []);
                setError("");
                setLastUpdated(new Date());
            }
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load user records."
            );
        } finally {
            setLoading(false);
        }
    }, [search, role, status]);

    const loadBarangays = useCallback(async () => {
        try {
            const response = await getBarangays();

            if (response.data.success) {
                setBarangays(response.data.barangays || []);
            }
        } catch {
            setError("Unable to load barangay options.");
        }
    }, []);

    useEffect(() => {
        setLoading(true);
        loadUsers();

        const interval = setInterval(loadUsers, 10000);

        return () => clearInterval(interval);
    }, [loadUsers]);

    useEffect(() => {
        loadBarangays();
    }, [loadBarangays]);

    const getRoleLabel = (userRole) => {
        const labels = {
            super_admin: "Super Admin",
            municipal_admin: "Municipal Admin",
            barangay_officer: "Barangay Officer",
            resident: "Resident"
        };

        return labels[userRole] || userRole || "Unknown";
    };

    const formatDate = (date) => {
        if (!date) return "—";

        return new Date(date).toLocaleDateString("en-PH", {
            year: "numeric",
            month: "short",
            day: "numeric"
        });
    };

    const resetForm = () => {
        setForm(emptyForm);
        setEditingUser(null);
        setShowForm(false);
    };

    const openCreateForm = () => {
        resetForm();
        setError("");
        setMessage("");
        setShowForm(true);
    };

    const openEditForm = (user) => {
        setEditingUser(user);

        setForm({
            name: user.name || "",
            email: user.email || "",
            password: "",
            role: user.role || "resident",
            barangayId: user.barangay?._id || ""
        });

        setError("");
        setMessage("");
        setShowForm(true);
    };

    const handleFormChange = (e) => {
        const { name, value } = e.target;

        setForm((previous) => ({
            ...previous,
            [name]: value,
            ...(name === "role" && value !== "barangay_officer"
                ? { barangayId: "" }
                : {})
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        setSaving(true);
        setError("");
        setMessage("");

        try {
            const data = { ...form };

            if (data.role === "barangay_officer") {
                if (!data.barangayId) {
                    setError("Please select a barangay for this officer.");
                    setSaving(false);
                    return;
                }
            } else {
                delete data.barangayId;
            }

            if (editingUser && !data.password) {
                delete data.password;
            }

            if (editingUser) {
                await updateUser(editingUser._id, data);
                setMessage("User account updated successfully.");
            } else {
                await createUser(data);
                setMessage("User account created successfully.");
            }

            resetForm();
            await loadUsers();
            await loadBarangays();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to save user account."
            );
        } finally {
            setSaving(false);
        }
    };

    const handleStatus = async (user) => {
        const action = user.isActive ? "deactivate" : "activate";

        if (!window.confirm(
            `Are you sure you want to ${action} ${user.name}'s account?`
        )) {
            return;
        }

        try {
            await updateUserStatus(user._id, !user.isActive);

            setMessage(`User account ${action}d successfully.`);
            setError("");
            await loadUsers();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to update user status."
            );
        }
    };

    const handleDelete = async (user) => {
        if (!window.confirm(
            `Deactivate the account belonging to ${user.name}?`
        )) {
            return;
        }

        try {
            await deleteUser(user._id);

            setMessage("User account deactivated successfully.");
            setError("");
            await loadUsers();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to deactivate user account."
            );
        }
    };

    return (
        <>
            <PageHeader
                title="User Management"
                description="Create, view, update, and manage authorized system accounts."
            />

            <section className="content-panel">
                <div className="users-toolbar">
                    <input
                        type="search"
                        placeholder="Search name or email..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />

                    <select value={role} onChange={(e) => setRole(e.target.value)}>
                        <option value="all">All Roles</option>
                        <option value="super_admin">Super Admin</option>
                        <option value="municipal_admin">Municipal Admin</option>
                        <option value="barangay_officer">Barangay Officer</option>
                        <option value="resident">Resident</option>
                    </select>

                    <select value={status} onChange={(e) => setStatus(e.target.value)}>
                        <option value="all">All Statuses</option>
                        <option value="active">Active</option>
                        <option value="inactive">Inactive</option>
                    </select>

                    <button type="button" onClick={openCreateForm}>
                        Create Account
                    </button>

                    <button
                        type="button"
                        className="secondary-button"
                        onClick={loadUsers}
                        disabled={loading}
                    >
                        Refresh
                    </button>
                </div>

                {error && (
                    <div className="users-error">{error}</div>
                )}

                {message && (
                    <div className="barangay-success">{message}</div>
                )}

                {showForm && (
                    <form className="user-form" onSubmit={handleSubmit}>
                        <h3>
                            {editingUser ? "Edit User Account" : "Create User Account"}
                        </h3>

                        <label>
                            Full Name
                            <input
                                name="name"
                                value={form.name}
                                onChange={handleFormChange}
                                required
                            />
                        </label>

                        <label>
                            Email Address
                            <input
                                type="email"
                                name="email"
                                value={form.email}
                                onChange={handleFormChange}
                                required
                            />
                        </label>

                        <label>
                            {editingUser
                                ? "New Password (leave blank to keep current password)"
                                : "Password"}
                            <input
                                type="password"
                                name="password"
                                value={form.password}
                                onChange={handleFormChange}
                                minLength={8}
                                required={!editingUser}
                                autoComplete="new-password"
                            />
                        </label>

                        <label>
                            Account Role
                            <select
                                name="role"
                                value={form.role}
                                onChange={handleFormChange}
                                required
                            >
                                <option value="resident">Resident</option>
                                <option value="barangay_officer">Barangay Officer</option>
                                <option value="municipal_admin">Municipal Admin</option>
                                <option value="super_admin">Super Admin</option>
                            </select>
                        </label>

                        {form.role === "barangay_officer" && (
                            <label>
                                Assigned Barangay
                                <select
                                    name="barangayId"
                                    value={form.barangayId}
                                    onChange={handleFormChange}
                                    required
                                >
                                    <option value="">Select Barangay</option>

                                    {barangays
                                        .filter((barangay) => {
                                            if (!barangay.isActive) return false;

                                            const noOfficer = !barangay.officer;
                                            const currentAssignment =
                                                editingUser?.role === "barangay_officer" &&
                                                String(editingUser.barangay?._id) ===
                                                String(barangay._id);

                                            return noOfficer || currentAssignment;
                                        })
                                        .map((barangay) => (
                                            <option
                                                key={barangay._id}
                                                value={barangay._id}
                                            >
                                                {barangay.name} - {barangay.municipality}
                                            </option>
                                        ))}
                                </select>
                            </label>
                        )}

                        <div className="user-form-actions">
                            <button type="submit" disabled={saving}>
                                {saving
                                    ? "Saving..."
                                    : editingUser
                                        ? "Save Changes"
                                        : "Create Account"}
                            </button>

                            <button
                                type="button"
                                className="secondary-button"
                                onClick={resetForm}
                                disabled={saving}
                            >
                                Cancel
                            </button>
                        </div>
                    </form>
                )}

                <div className="users-summary">
                    <strong>{users.length}</strong>
                    <span>Accounts found</span>
                </div>

                {loading ? (
                    <p className="users-message">Loading user records...</p>
                ) : users.length === 0 ? (
                    <p className="users-message">No user accounts found.</p>
                ) : (
                    <div className="users-table-wrapper">
                        <table className="users-table">
                            <thead>
                                <tr>
                                    <th>Name</th>
                                    <th>Email</th>
                                    <th>Role</th>
                                    <th>Barangay</th>
                                    <th>Status</th>
                                    <th>Registered</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>

                            <tbody>
                                {users.map((user) => (
                                    <tr key={user._id}>
                                        <td>{user.name || "—"}</td>
                                        <td>{user.email || "—"}</td>
                                        <td>
                                            <span className={`user-role role-${user.role}`}>
                                                {getRoleLabel(user.role)}
                                            </span>
                                        </td>
                                        <td>
                                            {user.barangay?.name || "—"}
                                        </td>
                                        <td>
                                            <span className={`barangay-status ${
                                                user.isActive ? "active" : "inactive"
                                            }`}>
                                                {user.isActive ? "Active" : "Inactive"}
                                            </span>
                                        </td>
                                        <td>{formatDate(user.createdAt)}</td>
                                        <td>
                                            <div className="user-actions">
                                                <button
                                                    type="button"
                                                    onClick={() => openEditForm(user)}
                                                >
                                                    Edit
                                                </button>

                                                <button
                                                    type="button"
                                                    className="secondary-button"
                                                    onClick={() => handleStatus(user)}
                                                >
                                                    {user.isActive ? "Deactivate" : "Activate"}
                                                </button>

                                                {user.isActive && (
                                                    <button
                                                        type="button"
                                                        className="danger-button"
                                                        onClick={() => handleDelete(user)}
                                                    >
                                                        Delete
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                <p className="users-last-updated">
                    Last updated:{" "}
                    {lastUpdated
                        ? lastUpdated.toLocaleTimeString()
                        : "Waiting for data..."}
                    {" · "}Auto-refresh every 10 seconds
                </p>
            </section>
        </>
    );
}
