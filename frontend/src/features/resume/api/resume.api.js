import axios from "axios";

const api = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL || "",
    withCredentials: true,
});

const RESUME_BASE_URL = "/api/resume";

// 401 refresh-and-retry interceptor (same pattern as auth.api.js)
api.interceptors.response.use(
    (response) => response,
    async (error) => {
        const originalRequest = error.config;

        if (
            error.response?.status === 401 &&
            !originalRequest._retry &&
            originalRequest.url !== "/api/auth/refresh-token"
        ) {
            originalRequest._retry = true;

            try {
                await api.post("/api/auth/refresh-token");
                const response = await api(originalRequest);
                return response;
            } catch (refreshError) {
                return Promise.reject(refreshError);
            }
        }

        return Promise.reject(error);
    }
);

export const resumeApi = {
    /**
     * Upload and parse a new resume
     * @param {File} file - Resume file (PDF or DOCX)
     * @param {string} track - Track: "target", "master", or "optimized"
     */
    upload: async (file, track = "target") => {
        const formData = new FormData();
        formData.append("resume", file);
        formData.append("track", track);

        const response = await api.post(RESUME_BASE_URL, formData, {
            headers: { "Content-Type": "multipart/form-data" },
        });
        return response.data;
    },

    /**
     * List all resume versions, optionally filtered by track
     * @param {string} [track] - Optional track filter
     */
    list: async (track) => {
        const response = await api.get(RESUME_BASE_URL, {
            params: track ? { track } : {},
        });
        return response.data;
    },

    /**
     * Get a specific resume version
     * @param {string} resumeId - Resume version ID
     */
    get: async (resumeId) => {
        const response = await api.get(`${RESUME_BASE_URL}/${resumeId}`);
        return response.data;
    },

    /**
     * Update parsed resume data
     * @param {string} resumeId - Resume version ID
     * @param {Object} data - Updated parsed data
     */
    update: async (resumeId, data) => {
        const response = await api.patch(`${RESUME_BASE_URL}/${resumeId}`, data);
        return response.data;
    },

    /**
     * Activate a resume version
     * @param {string} resumeId - Resume version ID
     */
    activate: async (resumeId) => {
        const response = await api.post(`${RESUME_BASE_URL}/${resumeId}/activate`);
        return response.data;
    },

    /**
     * Delete a resume version
     * @param {string} resumeId - Resume version ID
     */
    delete: async (resumeId) => {
        const response = await api.delete(`${RESUME_BASE_URL}/${resumeId}`);
        return response.data;
    },

    /**
     * Get analysis history for a resume version
     * @param {string} resumeId - Resume version ID
     */
    getHistory: async (resumeId) => {
        const response = await api.get(`${RESUME_BASE_URL}/${resumeId}/history`);
        return response.data;
    },
};