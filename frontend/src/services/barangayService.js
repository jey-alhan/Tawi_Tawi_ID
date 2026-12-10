import api from "./api";

export const getBarangays = () =>
  api.get("/barangays");

export const createBarangay = (data) =>
  api.post("/barangays", data);