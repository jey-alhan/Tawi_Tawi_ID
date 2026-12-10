
import axios from "axios";

const getApiBaseURL = () => {
  // Use the configured API URL if provided.
  const configuredURL = import.meta.env.VITE_API_BASE_URL;

  if (configuredURL) {
    return configuredURL;
  }

  // Automatically use the same hostname as the frontend.
  const hostname = window.location.hostname;

  return `http://${hostname}:5000/api`;
};

const api = axios.create({
  baseURL: getApiBaseURL(),

  headers: {
    "Content-Type": "application/json"
  },

  timeout: 15000
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("tawi_id_token");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

export default api;
