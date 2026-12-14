import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router";
import { FaArrowLeft, FaPlus, FaDownload, FaFilePdf, FaFileWord, FaTrashAlt, FaCheckCircle, FaClock, FaHistory, FaEye, FaEdit, FaChevronLeft, FaChevronRight } from "react-icons/fa";
import { ResumeUploader } from "../components/ResumeUploader";
import { ParsedResumeViewer } from "../components/ParsedResumeViewer";
import { VersionHistory } from "../components/VersionHistory";
import { useResume } from "../hooks/useResume";

const TRACKS = [
    { id: "target", label: "Target Role", icon: "🎯", description: "Tailored for specific job applications" },
    { id: "master", label: "Master Resume", icon: "📋", description: "Complete comprehensive resume" },
    { id: "optimized", label: "ATS Optimized", icon: "🤖", description: "Keyword-optimized for ATS systems" },
];

export const ResumeManagement = () => {
    const navigate = useNavigate();
    const {
        resumes,
        activeResume,
        loading,
        error,
        selectedTrack,
        viewMode,
        fetchResumes,
        uploadResume,
        getResume,
        updateResumeData,
        activateResumeVersion,
        deleteResumeVersion,
        setSelectedTrack,
        setViewMode,
        setActiveResume,
        clearError,
    } = useResume();

    const [editing, setEditing] = useState(false);
    const [activeVersionId, setActiveVersionId] = useState(null);
    const [showUploadModal, setShowUploadModal] = useState(false);
    const [selectedResumeForView, setSelectedResumeForView] = useState(null);

    // Load resumes on mount and track change
    useEffect(() => {
        fetchResumes();
    }, [fetchResumes]);

    useEffect(() => {
        fetchResumes(selectedTrack);
    }, [selectedTrack, fetchResumes]);

    const handleUpload = useCallback(async (file, track) => {
        const result = await uploadResume(file, track);
        setShowUploadModal(false);
        setActiveResume(result);
        setActiveVersionId(result._id);
        setSelectedResumeForView(null);
        setViewMode("detail");
        setEditing(false);
        return result;
    }, [uploadResume, setActiveResume, setViewMode]);

    const handleViewResume = useCallback(async (resumeId) => {
        try {
            const resume = await getResume(resumeId);
            setSelectedResumeForView(resume);
            setActiveVersionId(resumeId);
            setViewMode("detail");
            setEditing(false);
        } catch (err) {
            console.error("Failed to view resume:", err);
        }
    }, [getResume, setActiveVersionId, setViewMode]);

    const handleActivate = useCallback(async (resumeId) => {
        const track = resumes[selectedTrack]?.find(r => r._id === resumeId)?.track || selectedTrack;
        await activateResumeVersion(resumeId, track);
        // Refresh the list
        fetchResumes(selectedTrack);
    }, [activateResumeVersion, fetchResumes, resumes, selectedTrack]);

    const handleDelete = useCallback(async (resumeId) => {
        if (!window.confirm("Are you sure you want to delete this resume version? This action cannot be undone.")) {
            return;
        }
        await deleteResumeVersion(resumeId, selectedTrack);
    }, [deleteResumeVersion, selectedTrack]);

    const handleSaveEdits = useCallback(async (data) => {
        if (!activeVersionId) {
            throw new Error("No resume version is selected.")
        }
        const track = selectedResumeForView?.track || activeResume?.track || selectedTrack;
        const updatedResume = await updateResumeData(activeVersionId, track, data);
        setSelectedResumeForView(updatedResume);
        setActiveResume(updatedResume);
        setEditing(false);
    }, [activeVersionId, activeResume, selectedResumeForView, selectedTrack, updateResumeData, setActiveResume]);

    const handleCancelEdit = useCallback(() => {
        setEditing(false);
        setSelectedResumeForView(current => current ? { ...current } : current);
        setActiveResume(current => current ? { ...current } : current);
    }, [setActiveResume]);

    const handleNewUpload = useCallback(() => {
        setShowUploadModal(true);
        setViewMode("upload");
    }, [setViewMode]);

    const handleBackToList = useCallback(() => {
        setViewMode("list");
        setActiveResume(null);
        setActiveVersionId(null);
        setSelectedResumeForView(null);
        setEditing(false);
    }, [setViewMode, setActiveResume]);

    const currentTrackInfo = TRACKS.find(t => t.id === selectedTrack);
    const trackResumes = resumes[selectedTrack] || [];
    const activeResumeInTrack = trackResumes.find(r => r.isActive);

    // Determine which resume to show in detail view
    const displayResume = selectedResumeForView || activeResume;

    if (viewMode === "upload") {
        return (
            <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
                <div className="max-w-3xl mx-auto px-4 py-8">
                    {/* Header */}
                    <div className="mb-8">
                        <button
                            onClick={handleBackToList}
                            className="inline-flex items-center gap-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors mb-6"
                        >
                            <FaArrowLeft size={20} /> Back to Resume Management
                        </button>
                        <div className="text-center">
                            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Upload New Resume</h1>
                            <p className="text-gray-600 dark:text-gray-400">
                                Add a new version to your <strong>{currentTrackInfo?.label}</strong> track
                            </p>
                        </div>
                    </div>

                    {/* Upload Component */}
                    <ResumeUploader
                        onUpload={handleUpload}
                        track={selectedTrack}
                        disabled={loading}
                    />

                    {/* Track Selector */}
                    <div className="mt-8">
                        <div className="flex items-center justify-center gap-2 flex-wrap">
                            {TRACKS.map(track => (
                                <button
                                    key={track.id}
                                    onClick={() => {
                                        setSelectedTrack(track.id);
                                        setShowUploadModal(false);
                                        setViewMode("list");
                                    }}
                                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${track.id === selectedTrack
                                        ? "bg-blue-600 text-white"
                                        : "bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"
                                        }`}
                                >
                                    {track.icon} {track.label}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
            <div className="max-w-7xl mx-auto px-4 py-8">
                {/* Header */}
                <div className="mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Resume Management</h1>
                        <p className="text-gray-600 dark:text-gray-400 mt-1">
                            Manage multiple resume versions across different tracks
                        </p>
                    </div>
                    <button
                        onClick={handleNewUpload}
                        disabled={loading}
                        className="px-6 py-3 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2 disabled:opacity-50 self-start sm:self-auto"
                    >
                        <FaPlus size={20} /> Upload Resume
                    </button>
                </div>

                {/* Error Banner */}
                {error && (
                    <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg flex items-center justify-between text-red-700 dark:text-red-400" role="alert">
                        <span>{error}</span>
                        <button onClick={clearError} className="text-red-500 hover:text-red-700">
                            ×
                        </button>
                    </div>
                )}

                {/* Track Tabs */}
                <div className="mb-6 border-b border-gray-200 dark:border-gray-700">
                    <nav className="flex gap-1" role="tablist" aria-label="Resume tracks">
                        {TRACKS.map(track => {
                            const count = resumes[track.id]?.length || 0;
                            const isActive = track.id === selectedTrack;
                            return (
                                <button
                                    key={track.id}
                                    role="tab"
                                    aria-selected={isActive}
                                    aria-controls={`panel-${track.id}`}
                                    onClick={() => setSelectedTrack(track.id)}
                                    className={`px-4 py-3 rounded-t-lg font-medium text-sm transition-all ${isActive
                                        ? "bg-white dark:bg-gray-800 text-blue-600 dark:text-blue-400 border-b-2 border-blue-600"
                                        : "text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700/50"
                                        }`}
                                >
                                    <span className="flex items-center gap-2">
                                        <span>{track.icon}</span>
                                        <span>{track.label}</span>
                                        <span className="px-2 py-0.5 text-xs rounded-full bg-gray-100 dark:bg-gray-700">
                                            {count}
                                        </span>
                                    </span>
                                </button>
                            );
                        })}
                    </nav>
                </div>

                {/* Track Description */}
                <div className="mb-6 p-4 bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
                    <p className="text-gray-600 dark:text-gray-400 text-sm">{currentTrackInfo?.description}</p>
                </div>

                {/* Main Content */}
                {viewMode === "list" ? (
                    <div className="grid lg:grid-cols-3 gap-6">
                        {/* Version History Panel */}
                        <div className="lg:col-span-2">
                            <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
                                <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
                                    <h2 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                                        <FaHistory size={20} />
                                        Version History
                                    </h2>
                                    {activeResumeInTrack && (
                                        <span className="px-2 py-1 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 rounded-full text-xs font-medium flex items-center gap-1">
                                            <FaCheckCircle size={10} />
                                            v{activeResumeInTrack.version} Active
                                        </span>
                                    )}
                                </div>
                                <VersionHistory
                                    resumes={trackResumes}
                                    activeResumeId={activeResumeInTrack?._id}
                                    track={selectedTrack}
                                    onActivate={handleActivate}
                                    onView={handleViewResume}
                                    onDelete={handleDelete}
                                    loading={loading}
                                />
                            </div>
                        </div>

                        {/* Active Resume Preview / Quick Actions */}
                        <div className="space-y-4">
                            {activeResumeInTrack ? (
                                <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
                                    <h3 className="font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                                        <FaCheckCircle className="text-green-500" size={20} />
                                        Active Version
                                    </h3>
                                    <div className="space-y-3 text-sm">
                                        <p className="font-medium text-gray-900 dark:text-white truncate">{activeResumeInTrack.originalFileName}</p>
                                        <p className="text-gray-500 dark:text-gray-400">Version {activeResumeInTrack.version}</p>
                                        <p className="text-gray-500 dark:text-gray-400">
                                            {new Date(activeResumeInTrack.createdAt).toLocaleDateString()}
                                        </p>
                                        <div className="flex items-center gap-4 text-gray-400 dark:text-gray-500">
                                            <span>{activeResumeInTrack.metadata?.wordCount?.toLocaleString()} words</span>
                                            <span>{activeResumeInTrack.metadata?.pageCount} pages</span>
                                        </div>
                                    </div>
                                    <div className="mt-4 flex flex-col gap-2">
                                        <button
                                            onClick={() => handleViewResume(activeResumeInTrack._id)}
                                            className="px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors flex items-center justify-center gap-2"
                                        >
                                            <FaEye size={18} /> View Details
                                        </button>
                                        <button
                                            onClick={() => handleNewUpload()}
                                            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center justify-center gap-2"
                                        >
                                            <FaPlus size={18} /> Upload New Version
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-8 text-center">
                                    <FaFilePdf className="mx-auto text-6xl mb-4 text-gray-300 dark:text-gray-600" />
                                    <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-1">No Active Resume</h3>
                                    <p className="text-gray-500 dark:text-gray-400 mb-4">Upload your first resume to get started</p>
                                    <button
                                        onClick={handleNewUpload}
                                        className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors inline-flex items-center gap-2 mx-auto"
                                    >
                                        <FaPlus size={20} /> Upload Resume
                                    </button>
                                </div>
                            )}

                            {/* Quick Stats */}
                            <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
                                <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Track Statistics</h3>
                                <div className="space-y-3">
                                    {TRACKS.map(track => {
                                        const count = resumes[track.id]?.length || 0;
                                        const active = resumes[track.id]?.find(r => r.isActive);
                                        return (
                                            <div key={track.id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                                                <div className="flex items-center gap-3">
                                                    <span className="text-2xl">{track.icon}</span>
                                                    <div>
                                                        <p className="font-medium text-gray-900 dark:text-white">{track.label}</p>
                                                        <p className="text-sm text-gray-500 dark:text-gray-400">{count} version(s)</p>
                                                    </div>
                                                </div>
                                                {active && (
                                                    <span className="px-2 py-1 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 rounded-full text-xs">
                                                        v{active.version} Active
                                                    </span>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>
                    </div>
                ) : (
                    // Detail View
                    <div className="max-w-4xl mx-auto">
                        <div className="mb-6 flex items-center justify-between">
                            <button
                                onClick={handleBackToList}
                                className="text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors flex items-center gap-2"
                            >
                                <FaChevronLeft size={20} /> Back to List
                            </button>
                            {displayResume && (
                                <div className="flex items-center gap-2">
                                    {!editing && !displayResume.isActive && (
                                        <button
                                            onClick={() => handleActivate(displayResume._id)}
                                            disabled={loading}
                                            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center gap-2 disabled:opacity-50 text-sm"
                                        >
                                            <FaCheckCircle size={16} /> Set Active
                                        </button>
                                    )}
                                    {!editing && (
                                        <button
                                            onClick={() => setEditing(true)}
                                            disabled={loading}
                                            className="px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors flex items-center gap-2 disabled:opacity-50 text-sm"
                                        >
                                            <FaEdit size={16} /> Edit
                                        </button>
                                    )}
                                </div>
                            )}
                        </div>

                        {displayResume ? (
                            <ParsedResumeViewer
                                resume={displayResume}
                                onSave={handleSaveEdits}
                                onCancel={handleCancelEdit}
                                isEditing={editing}
                                readOnly={false}
                            />
                        ) : (
                            <div className="text-center py-12 text-gray-500 dark:text-gray-400">
                                <FaFilePdf className="mx-auto text-6xl mb-4 text-gray-300 dark:text-gray-600" />
                                <p className="text-lg">Select a resume to view details</p>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};