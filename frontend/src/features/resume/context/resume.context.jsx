import { createContext, useState, useCallback, useContext } from "react";

export const ResumeContext = createContext();

export const ResumeProvider = ({ children }) => {
    const [resumes, setResumes] = useState({ target: [], master: [], optimized: [] });
    const [activeResume, setActiveResume] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [selectedTrack, setSelectedTrack] = useState("target");
    const [viewMode, setViewMode] = useState("list"); // "list", "detail", "history"

    const clearError = useCallback(() => setError(null), []);

    const setResumesByTrack = useCallback((track, versions) => {
        setResumes(prev => ({ ...prev, [track]: versions }));
    }, []);

    const addResume = useCallback((resume) => {
        setResumes(prev => {
            const trackVersions = [...prev[resume.track]];
            // Insert at the beginning (newest first)
            trackVersions.unshift(resume);
            return { ...prev, [resume.track]: trackVersions };
        });
    }, []);

    const updateResume = useCallback((resumeId, track, updates) => {
        setResumes(prev => ({
            ...prev,
            [track]: prev[track].map(r => r._id === resumeId ? { ...r, ...updates } : r)
        }));
        if (activeResume && activeResume._id === resumeId) {
            setActiveResume(prev => ({ ...prev, ...updates }));
        }
    }, [activeResume]);

    const removeResume = useCallback((resumeId, track) => {
        setResumes(prev => ({
            ...prev,
            [track]: prev[track].filter(r => r._id !== resumeId)
        }));
        if (activeResume && activeResume._id === resumeId) {
            setActiveResume(null);
        }
    }, [activeResume]);

    const activateResume = useCallback((resumeId, track) => {
        setResumes(prev => ({
            ...prev,
            [track]: prev[track].map(r => ({
                ...r,
                isActive: r._id === resumeId
            }))
        }));
    }, []);

    return (
        <ResumeContext.Provider
            value={{
                resumes,
                setResumes,
                setResumesByTrack,
                activeResume,
                setActiveResume,
                loading,
                setLoading,
                error,
                setError,
                clearError,
                selectedTrack,
                setSelectedTrack,
                viewMode,
                setViewMode,
                addResume,
                updateResume,
                removeResume,
                activateResume,
            }}
        >
            {children}
        </ResumeContext.Provider>
    );
};

export const useResume = () => {
    const context = useContext(ResumeContext);
    if (!context) {
        throw new Error("useResume must be used within a ResumeProvider");
    }
    return context;
};