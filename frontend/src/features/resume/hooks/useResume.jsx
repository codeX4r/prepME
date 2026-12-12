import { useCallback, useEffect } from "react";
import { useResume as useResumeContext } from "../context/resume.context";
import { resumeApi } from "../api/resume.api";

export const useResume = () => {
    const {
        resumes,
        activeResume,
        loading,
        error,
        selectedTrack,
        viewMode,
        setResumes,
        setResumesByTrack,
        setActiveResume,
        setLoading,
        setError,
        clearError,
        setSelectedTrack,
        setViewMode,
        addResume,
        updateResume,
        removeResume,
        activateResume,
    } = useResumeContext();

    const fetchResumes = useCallback(async (track) => {
        setLoading(true);
        clearError();
        try {
            const data = await resumeApi.list(track);
            if (track) {
                setResumesByTrack(track, data.resumes[track] || []);
            } else {
                setResumes(data.resumes);
            }
        } catch (err) {
            setError(err.response?.data?.message || "Failed to load resumes");
        } finally {
            setLoading(false);
        }
    }, [setLoading, clearError, setResumesByTrack, setResumes, setError]);

    const uploadResume = useCallback(async (file, track = "target") => {
        setLoading(true);
        clearError();
        try {
            const data = await resumeApi.upload(file, track);
            addResume(data.resumeVersion);
            return data.resumeVersion;
        } catch (err) {
            const message = err.response?.data?.message || "Failed to upload resume";
            setError(message);
            throw new Error(message);
        } finally {
            setLoading(false);
        }
    }, [setLoading, clearError, addResume, setError]);

    const getResume = useCallback(async (resumeId) => {
        setLoading(true);
        clearError();
        try {
            const data = await resumeApi.get(resumeId);
            setActiveResume(data.resumeVersion);
            return data.resumeVersion;
        } catch (err) {
            const message = err.response?.data?.message || "Failed to fetch resume";
            setError(message);
            throw new Error(message);
        } finally {
            setLoading(false);
        }
    }, [setLoading, clearError, setActiveResume, setError]);

    const updateResumeData = useCallback(async (resumeId, track, data) => {
        setLoading(true);
        clearError();
        try {
            const result = await resumeApi.update(resumeId, data);
            updateResume(resumeId, track, result.resumeVersion);
            return result.resumeVersion;
        } catch (err) {
            const message = err.response?.data?.message || "Failed to update resume";
            setError(message);
            throw new Error(message);
        } finally {
            setLoading(false);
        }
    }, [setLoading, clearError, updateResume, setError]);

    const activateResumeVersion = useCallback(async (resumeId, track) => {
        setLoading(true);
        clearError();
        try {
            const data = await resumeApi.activate(resumeId);
            activateResume(resumeId, track);
            return data.resumeVersion;
        } catch (err) {
            const message = err.response?.data?.message || "Failed to activate resume";
            setError(message);
            throw new Error(message);
        } finally {
            setLoading(false);
        }
    }, [setLoading, clearError, activateResume, setError]);

    const deleteResumeVersion = useCallback(async (resumeId, track) => {
        setLoading(true);
        clearError();
        try {
            await resumeApi.delete(resumeId);
            removeResume(resumeId, track);
        } catch (err) {
            const message = err.response?.data?.message || "Failed to delete resume";
            setError(message);
            throw new Error(message);
        } finally {
            setLoading(false);
        }
    }, [setLoading, clearError, removeResume, setError]);

    const fetchHistory = useCallback(async (resumeId) => {
        setLoading(true);
        clearError();
        try {
            const data = await resumeApi.getHistory(resumeId);
            return data.analysisHistory;
        } catch (err) {
            const message = err.response?.data?.message || "Failed to fetch history";
            setError(message);
            throw new Error(message);
        } finally {
            setLoading(false);
        }
    }, [setLoading, clearError, setError]);

    const reparseResume = useCallback(async (resumeId) => {
        setLoading(true);
        clearError();
        try {
            const data = await resumeApi.reparse(resumeId);
            return data.resumeVersion;
        } catch (err) {
            const message = err.response?.data?.message || "Failed to re-parse resume";
            setError(message);
            throw new Error(message);
        } finally {
            setLoading(false);
        }
    }, [setLoading, clearError, setError]);

    return {
        // State
        resumes,
        activeResume,
        loading,
        error,
        selectedTrack,
        viewMode,

        // Actions
        fetchResumes,
        uploadResume,
        getResume,
        updateResumeData,
        activateResumeVersion,
        deleteResumeVersion,
        fetchHistory,
        reparseResume,

        // Setters
        setSelectedTrack,
        setViewMode,
        setActiveResume,
        clearError,
    };
};