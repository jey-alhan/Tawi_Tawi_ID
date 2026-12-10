import api from "./api";

export const getBlockchainRecords = () =>
  api.get("/blockchain/records");

export const anchorResident = (residentId) =>
  api.post(`/blockchain/anchor/${residentId}`);