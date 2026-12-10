
import api from "./api";

export const getMyResidentProfile = () =>
    api.get("/residents/me");

export const createResidentProfile = (data) =>
    api.post("/residents", data);

export const updateMyResidentProfile = (data) =>
    api.patch("/residents/me", data, {
        headers: {
            "Content-Type": "multipart/form-data"
        }
    });

// Convert the backend photo path into an accessible URL.
export const getResidentPhotoUrl = (photoPath) => {
    if (!photoPath) return "";

    const baseURL = api.defaults.baseURL || window.location.origin;
    const apiOrigin = new URL(
        baseURL,
        window.location.origin
    ).origin;

    return new URL(photoPath, apiOrigin).toString();
};
