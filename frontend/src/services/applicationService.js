
import api from "./api";

// Get applications for the logged-in user
export const getApplications = () =>
    api.get("/applications");

// Submit resident application
export const submitApplication = (data) =>
    api.post("/applications", data);

// Barangay Officer reviews an application
export const reviewApplication = (id, data) =>
    api.patch(`/applications/${id}/review`, data);

// Super Admin issues Digital Resident ID
export const issueResidentId = (id) =>
    api.patch(`/admin/applications/${id}/issue-id`);

// Super Admin anchors resident record to Hyperledger Fabric
export const anchorResidentRecord = (residentId) =>
    api.post(`/blockchain/anchor/${residentId}`);
