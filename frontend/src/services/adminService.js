
import api from "./api";

// ==========================================
// SUPER ADMIN DASHBOARD
// ==========================================

export const getAdminDashboardStats = () =>
    api.get("/admin/dashboard");

// ==========================================
// USER MANAGEMENT
// ==========================================

export const getUsers = (params = {}) =>
    api.get("/admin/users", { params });

export const createUser = (data) =>
    api.post("/admin/users", data);

export const updateUser = (id, data) =>
    api.patch(`/admin/users/${id}`, data);

export const updateUserStatus = (id, isActive) =>
    api.patch(`/admin/users/${id}/status`, { isActive });

export const deleteUser = (id) =>
    api.delete(`/admin/users/${id}`);

// ==========================================
// BARANGAY MANAGEMENT
// ==========================================

export const getBarangays = (params = {}) =>
    api.get("/admin/barangays", { params });

export const createBarangay = (data) =>
    api.post("/admin/barangays", data);

export const updateBarangay = (id, data) =>
    api.patch(`/admin/barangays/${id}`, data);

export const updateBarangayStatus = (id, isActive) =>
    api.patch(`/admin/barangays/${id}/status`, { isActive });

export const deleteBarangay = (id) =>
    api.delete(`/admin/barangays/${id}`);

// ==========================================
// BARANGAY OFFICER ACCOUNT MANAGEMENT
// ==========================================

export const createBarangayOfficer = (id, data) =>
    api.post(`/admin/barangays/${id}/officer`, data);

export const updateBarangayOfficer = (id, data) =>
    api.patch(`/admin/barangays/${id}/officer`, data);

// ==========================================
// REASSIGN BARANGAY OFFICER
// ==========================================

export const reassignBarangayOfficer = (officerId, barangayId) =>
    api.patch(`/admin/users/${officerId}`, {
        barangayId
    });
