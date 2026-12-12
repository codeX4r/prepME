import { useState, useCallback } from "react";
import { FaClock, FaCheckCircle, FaTrashAlt, FaEye, FaRedo, FaChevronDown, FaChevronRight, FaInfoCircle } from "react-icons/fa";

export const VersionHistory = ({
    resumes,
    activeResumeId,
    track,
    onActivate,
    onView,
    onDelete,
    onReparse,
    loading,
    disabled = false
}) => {
    const [expandedId, setExpandedId] = useState(null);

    const formatDate = (dateStr) => {
        if (!dateStr) return "";
        try {
            return new Date(dateStr).toLocaleDateString("en-US", {
                year: "numeric",
                month: "short",
                day: "numeric",
                hour: "2-digit",
                minute: "2-digit",
            });
        } catch {
            return dateStr;
        }
    };

    const formatFileSize = (bytes) => {
        if (!bytes) return "0 KB";
        const kb = bytes / 1024;
        if (kb < 1024) return `${kb.toFixed(1)} KB`;
        return `${(kb / 1024).toFixed(2)} MB`;
    };

    const getConfidenceColor = (confidence) => {
        if (confidence >= 0.8) return "text-green-600 dark:text-green-400";
        if (confidence >= 0.5) return "text-yellow-600 dark:text-yellow-400";
        return "text-red-600 dark:text-red-400";
    };

    const getConfidenceLabel = (confidence) => {
        if (confidence >= 0.8) return "High";
        if (confidence >= 0.5) return "Medium";
        return "Low";
    };

    if (!resumes || resumes.length === 0) {
        return (
            <div className="text-center py-12 text-gray-500 dark:text-gray-400">
                <FaClock className="mx-auto text-6xl mb-4 text-gray-300 dark:text-gray-600" />
                <p className="text-lg">No resume versions in this track</p>
                <p className="text-sm mt-1">Upload a resume to get started</p>
            </div>
        );
    }

    return (
        <div className="space-y-3" role="list" aria-label={`${track} resume versions`}>
            {resumes.map((resume, index) => {
                const isActive = resume._id === activeResumeId;
                const isExpanded = expandedId === resume._id;
                const latestAnalysis = resume.analysisHistory?.[resume.analysisHistory.length - 1];

                return (
                    <div
                        key={resume._id}
                        className={`bg-white dark:bg-gray-800 rounded-xl border transition-all duration-200 ${
                            isActive
                                ? "border-blue-500 bg-blue-50 dark:bg-blue-900/10 shadow-lg shadow-blue-500/10"
                                : "border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600"
                        }`}
                        role="listitem"
                    >
                        {/* Main version row */}
                        <button
                            type="button"
                            onClick={() => setExpandedId(isExpanded ? null : resume._id)}
                            className="w-full px-5 py-4 flex items-center gap-4 text-left focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 dark:focus:ring-offset-gray-800"
                            aria-expanded={isExpanded}
                            aria-controls={`version-details-${resume._id}`}
                        >
                            <div className="flex-shrink-0 w-12 h-12 rounded-lg flex items-center justify-center bg-gray-100 dark:bg-gray-700">
                                <span className="font-bold text-lg text-gray-700 dark:text-gray-300">v{resume.version}</span>
                            </div>

                            <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-3 flex-wrap">
                                    <h4 className="font-semibold text-gray-900 dark:text-white truncate">
                                        {resume.originalFileName}
                                    </h4>
                                    {isActive && (
                                        <span className="px-2 py-0.5 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded-full text-xs font-medium flex items-center gap-1">
                                            <FaCheckCircle size={10} />
                                            Active
                                        </span>
                                    )}
                                    <span className="px-2 py-0.5 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 rounded-full text-xs font-medium capitalize">
                                        {resume.track}
                                    </span>
                                </div>
                                <div className="flex items-center gap-4 mt-1 text-sm text-gray-500 dark:text-gray-400 flex-wrap">
                                    <span className="flex items-center gap-1">
                                        <FaClock size={14} />
                                        {formatDate(resume.createdAt)}
                                    </span>
                                    <span className="flex items-center gap-1">
                                        {formatFileSize(resume.fileSize)}
                                    </span>
                                    <span className="flex items-center gap-1">
                                        {resume.metadata?.wordCount ? `${resume.metadata.wordCount.toLocaleString()} words` : ""}
                                    </span>
                                    <span className="flex items-center gap-1">
                                        {resume.metadata?.pageCount ? `${resume.metadata.pageCount} pages` : ""}
                                    </span>
                                    {latestAnalysis && (
                                        <span className={`flex items-center gap-1 ${getConfidenceColor(latestAnalysis.confidence)}`}>
                                            <FaInfoCircle size={14} />
                                            {getConfidenceLabel(latestAnalysis.confidence)} confidence
                                        </span>
                                    )}
                                </div>
                            </div>

                            <div className="flex items-center gap-2">
                                <FaChevronDown
                                    size={20}
                                    className={`text-gray-400 transition-transform ${isExpanded ? "rotate-180" : ""}`}
                                />
                            </div>
                        </button>

                        {/* Expanded details */}
                        <div
                            id={`version-details-${resume._id}`}
                            className={`overflow-hidden transition-all duration-200 border-t border-gray-200 dark:border-gray-700 ${
                                isExpanded ? "max-h-[500px] opacity-100" : "max-h-0 opacity-0"
                            }`}
                            role="region"
                            aria-label={`Version ${resume.version} details`}
                        >
                            <div className="p-5 space-y-4">
                                {/* Analysis History */}
                                {resume.analysisHistory && resume.analysisHistory.length > 0 && (
                                    <div>
                                        <h5 className="font-medium text-gray-900 dark:text-white mb-3 flex items-center gap-2">
                                            <FaInfoCircle className="text-blue-500" size={18} />
                                            Analysis History
                                        </h5>
                                        <div className="space-y-2">
                                            {resume.analysisHistory.map((analysis, idx) => (
                                                <div
                                                    key={idx}
                                                    className="p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg border border-gray-200 dark:border-gray-600"
                                                >
                                                    <div className="flex items-center justify-between">
                                                        <div className="flex items-center gap-2">
                                                            <span className="font-medium text-gray-900 dark:text-white">
                                                                {analysis.modelVersion || "Unknown"}
                                                            </span>
                                                            <span className={`px-2 py-0.5 rounded-full text-xs ${getConfidenceColor(analysis.confidence)}`}>
                                                                {Math.round((analysis.confidence || 0) * 100)}%
                                                            </span>
                                                            {analysis.warnings && analysis.warnings.length > 0 && (
                                                                <span className="px-2 py-0.5 bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300 rounded-full text-xs">
                                                                    {analysis.warnings.length} warning(s)
                                                                </span>
                                                            )}
                                                        </div>
                                                        <span className="text-sm text-gray-500 dark:text-gray-400">
                                                            {formatDate(analysis.extractedAt)}
                                                        </span>
                                                    </div>
                                                    {analysis.sectionsExtracted && analysis.sectionsExtracted.length > 0 && (
                                                        <div className="mt-2 flex flex-wrap gap-1">
                                                            {analysis.sectionsExtracted.map((section, si) => (
                                                                <span key={si} className="px-2 py-0.5 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 rounded text-xs capitalize">
                                                                    {section}
                                                                </span>
                                                            ))}
                                                        </div>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* Actions */}
                                <div className="flex flex-wrap gap-3 pt-2 border-t border-gray-200 dark:border-gray-700">
                                    {!isActive && (
                                        <button
                                            type="button"
                                            onClick={() => onActivate?.(resume._id)}
                                            disabled={loading || disabled}
                                            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 flex items-center gap-2 text-sm"
                                        >
                                            <FaCheckCircle size={16} /> Set Active
                                        </button>
                                    )}
                                    <button
                                        type="button"
                                        onClick={() => onView?.(resume._id)}
                                        disabled={loading || disabled}
                                        className="px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors disabled:opacity-50 flex items-center gap-2 text-sm"
                                    >
                                        <FaEye size={16} /> View Details
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => onReparse?.(resume._id)}
                                        disabled={loading || disabled}
                                        className="px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors disabled:opacity-50 flex items-center gap-2 text-sm"
                                    >
                                        <FaRedo size={16} /> Re-parse
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => onDelete?.(resume._id)}
                                        disabled={loading || disabled || isActive}
                                        className="px-4 py-2 border border-red-300 dark:border-red-700 text-red-600 dark:text-red-400 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors disabled:opacity-50 flex items-center gap-2 text-sm"
                                    >
                                        <FaTrashAlt size={16} /> Delete
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                );
            })}
        </div>
    );
};