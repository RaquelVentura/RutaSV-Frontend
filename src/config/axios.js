import axios from "axios";
import { apiBaseUrl } from "../lib/resolveMediaUrl.js";

const baseUrl = apiBaseUrl;

const api = axios.create({
    // baseURL de la API de .NET
    baseURL: baseUrl
});

api.interceptors.request.use((config) => {
    const token = localStorage.getItem("token");
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

export default api;