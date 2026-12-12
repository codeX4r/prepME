import { useState, useCallback, useRef } from "react";
import { FaFilePdf, FaFileWord, FaUpload, FaSpinner, FaCheckCircle, FaExclamationTriangle, FaTrashAlt, FaEye } from "react-icons/fa";

const TRACKS = [
    { id: "target", label: "Target Role", description: "Tailored for a specific job application", icon: "🎯" },
    { id: "master", label: "Master Resume", description: "Complete comprehensive resume", icon: "📋" },
    { id: "optimized", label: "ATS Optimized", description: "Keyword-optimized for ATS systems", icon: "🤖" },
];

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const ALLOWED_TYPES = ["application/pdf", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"];

export const ResumeUploader = ({ onUpload, disabled, track: initialTrack }) => {
    const [selectedTrack, setSelectedTrack] = useState(initialTrack || "target");
    const [dragActive, setDragActive] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [progress, setProgress] = useState(0);
    const [error, setError] = useState(null);
    const [file, setFile] = useState(null);
    const fileInputRef = useRef(null);

    const validateFile = useCallback((f) => {
        if (!ALLOWED_TYPES.includes(f.type)) {
            setError("Invalid file type. Please upload a PDF or DOCX file.");
            return false;
        }
        if (f.size > MAX_FILE_SIZE) {
            setError("File size exceeds 10MB limit.");
            return false;
        }
        setError(null);
        return true;
    }, []);

    const handleFileSelect = useCallback((f) => {
        if (f && validateFile(f)) {
            setFile(f);
        }
    }, [validateFile]);

    const handleDrag = useCallback((e) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.type === "dragenter" || e.type === "dragover") {
            setDragActive(true);
        } else if (e.type === "dragleave") {
            setDragActive(false);
        }
    }, []);

    const handleDrop = useCallback((e) => {
        e.preventDefault();
        e.stopPropagation();
        setDragActive(false);
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            handleFileSelect(e.dataTransfer.files[0]);
        }
    }, [handleFileSelect]);

    const handleUpload = useCallback(async () => {
        if (!file || uploading) return;

        setUploading(true);
        setProgress(0);
        setError(null);

        try {
            // Simulate progress for better UX
            const progressInterval = setInterval(() => {
                setProgress(prev => Math.min(prev + 10, 90));
            }, 200);

            const result = await onUpload(file, selectedTrack);

            clearInterval(progressInterval);
            setProgress(100);
            setFile(null);
            setTimeout(() => setProgress(0), 500);

            return result;
        } catch (err) {
            setError(err.message || "Upload failed");
            setProgress(0);
            throw err;
        } finally {
            setUploading(false);
        }
    }, [file, uploading, onUpload, selectedTrack]);

    const handleRemoveFile = useCallback(() => {
        setFile(null);
        setError(null);
        setProgress(0);
        if (fileInputRef.current) {
            fileInputRef.current.value = "";
        }
    }, []);

    const handleFileInputChange = useCallback((e) => {
        if (e.target.files && e.target.files[0]) {
            handleFileSelect(e.target.files[0]);
        }
    }, [handleFileSelect]);

    return (
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
            <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                    Resume Track
                </label>
                <div className="grid grid-cols-3 gap-3" role="radiogroup" aria-label="Select resume track">
                    {TRACKS.map((track) => (
                        <button
                            key={track.id}
                            type="button"
                            role="radio"
                            aria-checked={selectedTrack === track.id}
                            onClick={() => !disabled && setSelectedTrack(track.id)}
                            disabled={disabled || uploading}
                            className={`relative p-4 rounded-lg border-2 transition-all ${
                                selectedTrack === track.id
                                    ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20"
                                    : "border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600"
                            } ${disabled ? "opacity-50 cursor-not-allowed" : ""}`}
                        >
                            <div className="text-2xl mb-2">{track.icon}</div>
                            <div className="font-medium text-gray-900 dark:text-white">{track.label}</div>
                            <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">{track.description}</div>
                            {selectedTrack === track.id && (
                                <div className="absolute top-2 right-2 w-5 h-5 bg-blue-500 text-white rounded-full flex items-center justify-center">
                                    <FaCheckCircle size={12} />
                                </div>
                            )}
                        </button>
                    ))}
                </div>
            </div>

            <div
                className={`relative border-2 border-dashed rounded-xl p-8 text-center transition-colors ${
                    dragActive
                        ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20"
                        : "border-gray-300 dark:border-gray-600 hover:border-gray-400 dark:hover:border-gray-500"
                } ${disabled ? "opacity-50 cursor-not-allowed" : ""}`}
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
                role="button"
                tabIndex={disabled ? -1 : 0}
                onKeyDown={(e) => !disabled && (e.key === "Enter" || e.key === " ") && fileInputRef.current?.click()}
                aria-label="Drag and drop area for resume upload"
            >
                <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.docx"
                    onChange={handleFileInputChange}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    disabled={disabled || uploading}
                    aria-label="Choose resume file"
                />

                {file ? (
                    <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                        <div className="flex items-center gap-4">
                            <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${
                                file.type === "application/pdf"
                                    ? "bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400"
                                    : "bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400"
                            }`}>
                                {file.type === "application/pdf" ? <FaFilePdf size={24} /> : <FaFileWord size={24} />}
                            </div>
                            <div className="text-left">
                                <p className="font-medium text-gray-900 dark:text-white truncate max-w-xs">{file.name}</p>
                                <p className="text-sm text-gray-500 dark:text-gray-400">
                                    {(file.size / 1024 / 1024).toFixed(2)} MB
                                </p>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={handleRemoveFile}
                            disabled={uploading}
                            className="text-gray-400 hover:text-red-500 dark:hover:text-red-400 p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors"
                            aria-label="Remove file"
                        >
                            <FaTrashAlt size={20} />
                        </button>
                    </div>
                ) : (
                    <div className="space-y-3">
                        <div className="w-16 h-16 mx-auto rounded-full bg-gray-100 dark:bg-gray-700 flex items-center justify-center">
                            <FaUpload size={32} className="text-gray-400 dark:text-gray-500" />
                        </div>
                        <p className="text-gray-700 dark:text-gray-300 font-medium">Drag & drop your resume here</p>
                        <p className="text-sm text-gray-500 dark:text-gray-400">or click to browse</p>
                        <p className="text-xs text-gray-400 dark:text-gray-500">PDF or DOCX • Max 10MB</p>
                    </div>
                )}

                {progress > 0 && progress < 100 && (
                    <div className="absolute bottom-0 left-0 right-0 h-1 bg-blue-500/20 rounded-b-xl overflow-hidden">
                        <div
                            className="h-full bg-blue-500 transition-all duration-300 ease-out"
                            style={{ width: `${progress}%` }}
                            role="progressbar"
                            aria-valuenow={progress}
                            aria-valuemin={0}
                            aria-valuemax={100}
                        />
                    </div>
                )}
            </div>

            {error && (
                <div className="mt-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg flex items-center gap-2 text-red-700 dark:text-red-400" role="alert">
                    <FaExclamationTriangle size={20} />
                    <span>{error}</span>
                </div>
            )}

            <div className="mt-6 flex gap-3">
                <button
                    type="button"
                    onClick={handleUpload}
                    disabled={!file || uploading || disabled}
                    className="flex-1 py-3 px-6 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 dark:focus:ring-offset-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
                >
                    {uploading ? (
                        <>
                            <FaSpinner className="animate-spin" size={20} />
                            Uploading... {progress}%
                        </>
                    ) : (
                        <>
                            <FaUpload size={20} />
                            Upload & Parse Resume
                        </>
                    )}
                </button>
            </div>
        </div>
    );
};