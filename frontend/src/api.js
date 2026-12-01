import axios from "axios";
const baseURL = import.meta.env.DEV
  ? "/api/v1"
  : import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:5000/api/v1";
const api = axios.create({ baseURL });
api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem("yuvaa_access_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
export default api;
