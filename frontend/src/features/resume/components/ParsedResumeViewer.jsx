import { useState, useCallback, useEffect } from "react";
import { FaSave, FaPlus, FaTrashAlt, FaChevronDown, FaChevronRight, FaClock, FaUniversity, FaBriefcase, FaAward, FaCode, FaLinkedin, FaGithub, FaMapMarkerAlt, FaPhone, FaEnvelope, FaGlobe, FaSpinner, FaFilePdf } from "react-icons/fa";

const PROFICIENCY_LEVELS = ["Beginner", "Intermediate", "Advanced"];
const EXPERIENCE_TYPES = ["Internship", "Full-time", "Freelance", "Project"];

const SectionCard = ({ title, icon, children, collapsible = true, defaultOpen = true }) => {
    const [isOpen, setIsOpen] = useState(defaultOpen);

    return (
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
            <div
                className="px-5 py-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between cursor-pointer"
                onClick={() => collapsible && setIsOpen(!isOpen)}
            >
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center text-blue-600 dark:text-blue-400">
                        {icon}
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white">{title}</h3>
                </div>
                {collapsible && (
                    <FaChevronDown
                        size={20}
                        className={`text-gray-400 transition-transform ${isOpen ? "rotate-180" : ""}`}
                    />
                )}
            </div>
            <div className={`overflow-hidden transition-all duration-200 ${isOpen ? "max-h-[2000px] opacity-100" : "max-h-0 opacity-0"}`}>
                <div className="p-5">{children}</div>
            </div>
        </div>
    );
};

const EditableField = ({ label, value, onChange, type = "text", placeholder, required = false, disabled = false }) => (
    <div className="mb-4">
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 flex items-center gap-1">
            {label} {required && <span className="text-red-500">*</span>}
        </label>
        <input
            type={type}
            value={value || ""}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            disabled={disabled}
            className={`w-full px-4 py-2 rounded-lg border ${
                disabled
                    ? "bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400 border-gray-200 dark:border-gray-600"
                    : "bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            } text-gray-900 dark:text-white`}
            aria-label={label}
        />
    </div>
);

const EditableTextarea = ({ label, value, onChange, placeholder, rows = 3, disabled = false }) => (
    <div className="mb-4">
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{label}</label>
        <textarea
            value={value || ""}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            rows={rows}
            disabled={disabled}
            className={`w-full px-4 py-2 rounded-lg border ${
                disabled
                    ? "bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400 border-gray-200 dark:border-gray-600"
                    : "bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            } text-gray-900 dark:text-white resize-y`}
            aria-label={label}
        />
    </div>
);

const SelectField = ({ label, value, onChange, options, placeholder, disabled = false }) => (
    <div className="mb-4">
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{label}</label>
        <select
            value={value || ""}
            onChange={(e) => onChange(e.target.value)}
            disabled={disabled}
            className={`w-full px-4 py-2 rounded-lg border ${
                disabled
                    ? "bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400 border-gray-200 dark:border-gray-600"
                    : "bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            } text-gray-900 dark:text-white`}
            aria-label={label}
        >
            <option value="" disabled>{placeholder || "Select..."}</option>
            {options.map(opt => (
                <option key={opt} value={opt}>{opt}</option>
            ))}
        </select>
    </div>
);

const ArrayEditor = ({
    title,
    icon,
    items,
    onChange,
    renderItem,
    renderEmpty,
    defaultOpen = true,
    disabled = false,
    addButtonLabel = "Add Item",
    createItem = () => ({})
}) => {
    return (
        <SectionCard title={title} icon={icon} defaultOpen={defaultOpen}>
            <div className="space-y-4">
                {items.length === 0 ? (
                    <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                        {renderEmpty ? renderEmpty() : <p>No items yet. Click "{addButtonLabel}" to add one.</p>}
                    </div>
                ) : (
                    items.map((item, index) => (
                        <div key={`${item._id || index}`} className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 relative">
                            {renderItem(item, index, (newItem) => {
                                const updated = [...items];
                                updated[index] = newItem;
                                onChange(updated);
                            }, () => {
                                const updated = items.filter((_, i) => i !== index);
                                onChange(updated);
                            })}
                        </div>
                    ))
                )}
                {!disabled && (
                    <button
                        type="button"
                        onClick={() => onChange([...items, createItem()])}
                        className="w-full py-2 px-4 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg text-gray-600 dark:text-gray-400 hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-400 transition-colors flex items-center justify-center gap-2"
                    >
                        <FaPlus size={18} /> {addButtonLabel}
                    </button>
                )}
            </div>
        </SectionCard>
    );
};

const formatDate = (dateStr) => {
    if (!dateStr) return "";
    try {
        return new Date(dateStr).toISOString().split("T")[0];
    } catch {
        return dateStr;
    }
};

export const ParsedResumeViewer = ({
    resume,
    onSave,
    onCancel,
    isEditing = false,
    readOnly = false
}) => {
    const createResumeData = useCallback((resumeData) => {
        const parsedData = resumeData?.parsedData || {};
        const experience = Array.isArray(parsedData.experience) ? parsedData.experience : [];
        const projects = Array.isArray(parsedData.projects) ? parsedData.projects : [];
        const projectKeys = new Set(projects.map(project => `${project.title?.trim().toLowerCase()}|${formatDate(project.startDate)}`));
        const legacyProjects = experience
            .filter(entry => entry.type === "Project" && entry.title)
            .filter(entry => !projectKeys.has(`${entry.title.trim().toLowerCase()}|${formatDate(entry.startDate)}`))
            .map(entry => ({
                title: entry.title,
                organization: entry.organization || "",
                description: entry.summary || "",
                techStack: [],
                liveUrl: "",
                repoUrl: "",
                startDate: entry.startDate || "",
                endDate: entry.endDate || "",
                currentlyWorking: Boolean(entry.currentlyWorking),
                highlights: entry.summary ? entry.summary.split(/\r?\n/).filter(Boolean) : [],
            }));

        return {
            personalDetails: parsedData.personalDetails || {},
            education: Array.isArray(parsedData.education) ? parsedData.education : [],
            skills: Array.isArray(parsedData.skills) ? parsedData.skills : [],
            experience: experience.filter(entry => entry.type !== "Project"),
            projects: [...projects, ...legacyProjects],
            certifications: Array.isArray(parsedData.certifications) ? parsedData.certifications : [],
            githubProfile: parsedData.githubProfile || {},
            linkedinProfile: parsedData.linkedinProfile || {},
            targetRoles: Array.isArray(parsedData.targetRoles) ? parsedData.targetRoles : [],
            experienceLevel: parsedData.experienceLevel || "",
        };
    }, []);
    const [data, setData] = useState(() => createResumeData(resume));

    const [saving, setSaving] = useState(false);
    const [saveError, setSaveError] = useState("");

    useEffect(() => {
        setData(createResumeData(resume));
        setSaveError("");
    }, [createResumeData, resume]);

    const updateField = useCallback((section, field, value) => {
        setData(prev => ({
            ...prev,
            [section]: {
                ...prev[section],
                [field]: value,
            },
        }));
    }, []);

    const handleSave = useCallback(async () => {
        setSaving(true);
        setSaveError("");
        try {
            await onSave(data);
        } catch (err) {
            setSaveError(err.message || "Failed to save resume changes. Please try again.");
        } finally {
            setSaving(false);
        }
    }, [data, onSave]);

    // Render functions for array editors
    const renderEducation = (item, index, onUpdate, onDelete) => {
        const edu = item || { degree: "", institution: "", branch: "", startDate: "", endDate: "", graduationYear: "", score: "", currentlyStudying: false };
        const disabled = readOnly || !isEditing;

        if (!isEditing) {
            return (
                <div className="space-y-2">
                    <div className="flex items-center gap-2">
                        <FaUniversity className="text-blue-500" size={18} />
                        <span className="font-medium text-gray-900 dark:text-white">{edu.degree}</span>
                        {edu.branch && <span className="text-gray-500 dark:text-gray-400">({edu.branch})</span>}
                    </div>
                    <p className="text-gray-600 dark:text-gray-400 ml-6">{edu.institution}</p>
                    <p className="text-sm text-gray-400 dark:text-gray-500 ml-6">
                        {edu.startDate && formatDate(edu.startDate)} - {edu.currentlyStudying ? "Present" : (edu.endDate ? formatDate(edu.endDate) : "")}
                        {edu.graduationYear && ` • Grad: ${edu.graduationYear}`}
                        {edu.score && ` • ${edu.score}`}
                    </p>
                </div>
            );
        }

        return (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <EditableField label="Degree" value={edu.degree} onChange={v => onUpdate({ ...edu, degree: v })} required disabled={disabled} />
                <EditableField label="Institution" value={edu.institution} onChange={v => onUpdate({ ...edu, institution: v })} required disabled={disabled} />
                <EditableField label="Branch/Specialization" value={edu.branch} onChange={v => onUpdate({ ...edu, branch: v })} disabled={disabled} />
                <SelectField label="Start Date" value={formatDate(edu.startDate)} onChange={v => onUpdate({ ...edu, startDate: v })} options={[]} placeholder="YYYY-MM-DD" disabled={disabled} />
                <SelectField label="End Date" value={formatDate(edu.endDate)} onChange={v => onUpdate({ ...edu, endDate: v })} options={[]} placeholder="YYYY-MM-DD" disabled={disabled} />
                <EditableField label="Graduation Year" value={edu.graduationYear?.toString() || ""} onChange={v => onUpdate({ ...edu, graduationYear: v ? parseInt(v) : null })} type="number" disabled={disabled} />
                <EditableField label="Score/CGPA" value={edu.score} onChange={v => onUpdate({ ...edu, score: v })} disabled={disabled} />
                <div className="flex items-center gap-2">
                    <input
                        type="checkbox"
                        id={`currentlyStudying-${index}`}
                        checked={edu.currentlyStudying}
                        onChange={e => onUpdate({ ...edu, currentlyStudying: e.target.checked })}
                        disabled={disabled}
                        className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                    />
                    <label htmlFor={`currentlyStudying-${index}`} className="text-sm text-gray-700 dark:text-gray-300">Currently studying</label>
                </div>
                {!readOnly && isEditing && (
                    <button
                        type="button"
                        onClick={onDelete}
                        disabled={disabled}
                        className="text-red-500 hover:text-red-700 p-2"
                        aria-label="Delete education"
                    >
                        <FaTrashAlt size={18} />
                    </button>
                )}
            </div>
        );
    };

    const renderSkill = (item, index, onUpdate, onDelete) => {
        const skill = item || { name: "", proficiency: "Intermediate", category: "" };
        const disabled = readOnly || !isEditing;

        if (!isEditing) {
            return (
                <div className="flex items-center gap-3 flex-wrap">
                    <span className="px-3 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded-full text-sm font-medium">{skill.name}</span>
                    <span className="px-2 py-1 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 rounded-full text-xs">
                        {skill.proficiency}
                    </span>
                    {skill.category && (
                        <span className="px-2 py-1 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 rounded-full text-xs">
                            {skill.category}
                        </span>
                    )}
                </div>
            );
        }

        return (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <EditableField label="Skill Name" value={skill.name} onChange={v => onUpdate({ ...skill, name: v })} required disabled={disabled} />
                <SelectField
                    label="Proficiency"
                    value={skill.proficiency}
                    onChange={v => onUpdate({ ...skill, proficiency: v })}
                    options={PROFICIENCY_LEVELS}
                    disabled={disabled}
                />
                <EditableField label="Category" value={skill.category} onChange={v => onUpdate({ ...skill, category: v })} placeholder="e.g., Languages, Frameworks, Tools" disabled={disabled} />
                {!readOnly && isEditing && (
                    <button
                        type="button"
                        onClick={onDelete}
                        disabled={disabled}
                        className="text-red-500 hover:text-red-700 p-2 self-end"
                        aria-label="Delete skill"
                    >
                        <FaTrashAlt size={18} />
                    </button>
                )}
            </div>
        );
    };

    const renderExperience = (item, index, onUpdate, onDelete) => {
        const exp = item || { title: "", organization: "", type: "Full-time", startDate: "", endDate: "", currentlyWorking: false, summary: "" };
        const disabled = readOnly || !isEditing;

        if (!isEditing) {
            return (
                <div className="space-y-2">
                    <div className="flex items-center gap-2 flex-wrap">
                        <FaBriefcase className="text-blue-500" size={18} />
                        <span className="font-medium text-gray-900 dark:text-white">{exp.title}</span>
                        <span className="text-gray-500 dark:text-gray-400">at</span>
                        <span className="font-medium text-gray-700 dark:text-gray-300">{exp.organization}</span>
                        <span className="px-2 py-0.5 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 rounded text-xs">{exp.type}</span>
                    </div>
                    <p className="text-sm text-gray-400 dark:text-gray-500 ml-6">
                        {formatDate(exp.startDate)} - {exp.currentlyWorking ? "Present" : (exp.endDate ? formatDate(exp.endDate) : "")}
                    </p>
                    {exp.summary && (
                        <p className="text-gray-600 dark:text-gray-400 ml-6 mt-2 whitespace-pre-line">{exp.summary}</p>
                    )}
                </div>
            );
        }

        return (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <EditableField label="Job Title" value={exp.title} onChange={v => onUpdate({ ...exp, title: v })} required disabled={disabled} />
                <EditableField label="Organization" value={exp.organization} onChange={v => onUpdate({ ...exp, organization: v })} required disabled={disabled} />
                <SelectField
                    label="Type"
                    value={exp.type}
                    onChange={v => onUpdate({ ...exp, type: v })}
                    options={EXPERIENCE_TYPES}
                    disabled={disabled}
                />
                <EditableField label="Start Date" value={formatDate(exp.startDate)} onChange={v => onUpdate({ ...exp, startDate: v })} type="date" disabled={disabled} />
                <EditableField label="End Date" value={formatDate(exp.endDate)} onChange={v => onUpdate({ ...exp, endDate: v })} type="date" disabled={disabled || exp.currentlyWorking} />
                <div className="flex items-center gap-2">
                    <input
                        type="checkbox"
                        id={`currentlyWorking-${index}`}
                        checked={exp.currentlyWorking}
                        onChange={e => onUpdate({ ...exp, currentlyWorking: e.target.checked, endDate: e.target.checked ? "" : exp.endDate })}
                        disabled={disabled}
                        className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                    />
                    <label htmlFor={`currentlyWorking-${index}`} className="text-sm text-gray-700 dark:text-gray-300">Currently working here</label>
                </div>
                <EditableTextarea label="Summary" value={exp.summary} onChange={v => onUpdate({ ...exp, summary: v })} placeholder="Key achievements and responsibilities" disabled={disabled} className="md:col-span-2" />
                {!readOnly && isEditing && (
                    <button
                        type="button"
                        onClick={onDelete}
                        disabled={disabled}
                        className="text-red-500 hover:text-red-700 p-2 self-end"
                        aria-label="Delete experience"
                    >
                        <FaTrashAlt size={18} />
                    </button>
                )}
            </div>
        );
    };

    const renderProject = (item, index, onUpdate, onDelete) => {
        const project = item || {
            title: "",
            organization: "",
            description: "",
            techStack: [],
            liveUrl: "",
            repoUrl: "",
            startDate: "",
            endDate: "",
            currentlyWorking: false,
            highlights: [],
        };
        const disabled = readOnly || !isEditing;

        if (!isEditing) {
            return (
                <div className="space-y-3">
                    <div className="flex items-center gap-2 flex-wrap">
                        <FaCode className="text-blue-500" size={18} />
                        <span className="font-medium text-gray-900 dark:text-white">{project.title}</span>
                        {project.organization && <span className="text-gray-500 dark:text-gray-400">{project.organization}</span>}
                    </div>
                    {(project.startDate || project.endDate || project.currentlyWorking) && (
                        <p className="text-sm text-gray-400 dark:text-gray-500 ml-6">
                            {formatDate(project.startDate)} - {project.currentlyWorking ? "Present" : formatDate(project.endDate)}
                        </p>
                    )}
                    {project.techStack?.length > 0 && (
                        <div className="flex flex-wrap gap-2 ml-6">
                            {project.techStack.map((technology, technologyIndex) => (
                                <span key={`${technology}-${technologyIndex}`} className="px-2 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded-full text-xs">
                                    {technology}
                                </span>
                            ))}
                        </div>
                    )}
                    {project.description && <p className="text-gray-600 dark:text-gray-400 ml-6 whitespace-pre-line">{project.description}</p>}
                    {project.highlights?.length > 0 && (
                        <ul className="list-disc ml-10 text-gray-600 dark:text-gray-400 space-y-1">
                            {project.highlights.map((highlight, highlightIndex) => <li key={`${highlight}-${highlightIndex}`}>{highlight}</li>)}
                        </ul>
                    )}
                    {(project.liveUrl || project.repoUrl) && (
                        <div className="flex flex-wrap gap-4 ml-6 text-sm">
                            {project.liveUrl && <a className="text-blue-600 dark:text-blue-400 hover:underline" href={project.liveUrl} target="_blank" rel="noopener noreferrer">Live project</a>}
                            {project.repoUrl && <a className="text-blue-600 dark:text-blue-400 hover:underline" href={project.repoUrl} target="_blank" rel="noopener noreferrer">Source code</a>}
                        </div>
                    )}
                </div>
            );
        }

        return (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <EditableField label="Project Title" value={project.title} onChange={v => onUpdate({ ...project, title: v })} required disabled={disabled} />
                <EditableField label="Organization / Context" value={project.organization} onChange={v => onUpdate({ ...project, organization: v })} placeholder="Personal, academic, or organization" disabled={disabled} />
                <EditableField
                    label="Tech Stack"
                    value={(project.techStack || []).join(", ")}
                    onChange={v => onUpdate({ ...project, techStack: v.split(",").map(item => item.trim()).filter(Boolean) })}
                    placeholder="React, Node.js, MongoDB"
                    disabled={disabled}
                />
                <EditableField label="Live URL" value={project.liveUrl} onChange={v => onUpdate({ ...project, liveUrl: v })} type="url" disabled={disabled} />
                <EditableField label="Repository URL" value={project.repoUrl} onChange={v => onUpdate({ ...project, repoUrl: v })} type="url" disabled={disabled} />
                <EditableField label="Start Date" value={formatDate(project.startDate)} onChange={v => onUpdate({ ...project, startDate: v })} type="date" disabled={disabled} />
                <EditableField label="End Date" value={formatDate(project.endDate)} onChange={v => onUpdate({ ...project, endDate: v })} type="date" disabled={disabled || project.currentlyWorking} />
                <div className="flex items-center gap-2">
                    <input
                        type="checkbox"
                        id={`projectCurrentlyWorking-${index}`}
                        checked={Boolean(project.currentlyWorking)}
                        onChange={e => onUpdate({ ...project, currentlyWorking: e.target.checked, endDate: e.target.checked ? "" : project.endDate })}
                        disabled={disabled}
                        className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                    />
                    <label htmlFor={`projectCurrentlyWorking-${index}`} className="text-sm text-gray-700 dark:text-gray-300">Ongoing project</label>
                </div>
                <div className="md:col-span-2">
                    <EditableTextarea label="Summary" value={project.description} onChange={v => onUpdate({ ...project, description: v })} placeholder="What the project does and your contribution" disabled={disabled} />
                    <EditableTextarea
                        label="Highlights"
                        value={(project.highlights || []).join("\n")}
                        onChange={v => onUpdate({ ...project, highlights: v.split("\n").map(item => item.trim()).filter(Boolean) })}
                        placeholder="One achievement per line"
                        disabled={disabled}
                    />
                </div>
                {!readOnly && isEditing && (
                    <button
                        type="button"
                        onClick={onDelete}
                        disabled={disabled}
                        className="text-red-500 hover:text-red-700 p-2 self-end"
                        aria-label="Delete project"
                    >
                        <FaTrashAlt size={18} />
                    </button>
                )}
            </div>
        );
    };

    const renderCertification = (item, index, onUpdate, onDelete) => {
        const cert = item || { name: "", issuer: "", issueDate: "", credentialUrl: "", credentialId: "", expiryDate: "" };
        const disabled = readOnly || !isEditing;

        if (!isEditing) {
            return (
                <div className="flex items-center gap-3 flex-wrap">
                    <FaAward className="text-yellow-500" size={20} />
                    <div>
                        <p className="font-medium text-gray-900 dark:text-white">{cert.name}</p>
                        <p className="text-sm text-gray-500 dark:text-gray-400">{cert.issuer} • {formatDate(cert.issueDate)}</p>
                    </div>
                </div>
            );
        }

        return (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <EditableField label="Certification Name" value={cert.name} onChange={v => onUpdate({ ...cert, name: v })} required disabled={disabled} />
                <EditableField label="Issuer" value={cert.issuer} onChange={v => onUpdate({ ...cert, issuer: v })} required disabled={disabled} />
                <SelectField label="Issue Date" value={formatDate(cert.issueDate)} onChange={v => onUpdate({ ...cert, issueDate: v })} options={[]} placeholder="YYYY-MM-DD" disabled={disabled} />
                <SelectField label="Expiry Date" value={formatDate(cert.expiryDate)} onChange={v => onUpdate({ ...cert, expiryDate: v })} options={[]} placeholder="YYYY-MM-DD" disabled={disabled} />
                <EditableField label="Credential ID" value={cert.credentialId} onChange={v => onUpdate({ ...cert, credentialId: v })} disabled={disabled} />
                <EditableField label="Credential URL" value={cert.credentialUrl} onChange={v => onUpdate({ ...cert, credentialUrl: v })} type="url" disabled={disabled} />
                {!readOnly && isEditing && (
                    <button
                        type="button"
                        onClick={onDelete}
                        disabled={disabled}
                        className="text-red-500 hover:text-red-700 p-2 self-end"
                        aria-label="Delete certification"
                    >
                        <FaTrashAlt size={18} />
                    </button>
                )}
            </div>
        );
    };

    const emptyEducation = () => <p className="text-gray-500 dark:text-gray-400">No education entries yet. Add your degrees and certifications.</p>;
    const emptySkills = () => <p className="text-gray-500 dark:text-gray-400">No skills listed. Add your technical and soft skills.</p>;
    const emptyExperience = () => <p className="text-gray-500 dark:text-gray-400">No work experience added yet.</p>;
    const emptyProjects = () => <p className="text-gray-500 dark:text-gray-400">No projects added yet.</p>;
    const emptyCertifications = () => <p className="text-gray-500 dark:text-gray-400">No certifications yet. Add professional certifications and credentials.</p>;

    if (!resume) {
        return (
            <div className="text-center py-12 text-gray-500 dark:text-gray-400">
                <FaFilePdf className="mx-auto text-6xl mb-4 text-gray-300 dark:text-gray-600" />
                <p className="text-lg">No resume selected</p>
                <p className="text-sm mt-1">Upload a resume to view parsed data</p>
            </div>
        );
    }

    return (
        <div className="space-y-6 max-h-[70vh] overflow-y-auto pr-2">
            {/* Header with version info */}
            <div className="flex items-center justify-between flex-wrap gap-4 mb-4 pb-4 border-b border-gray-200 dark:border-gray-700">
                <div>
                    <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                        {resume.originalFileName}
                    </h2>
                    <div className="flex items-center gap-4 mt-1 text-sm text-gray-500 dark:text-gray-400">
                        <span className="flex items-center gap-1">
                            <FaClock size={14} />
                            v{resume.version} • {resume.track}
                        </span>
                        {resume.isActive && (
                            <span className="px-2 py-0.5 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 rounded-full text-xs">
                                Active
                            </span>
                        )}
                        <span className="flex items-center gap-1">
                            {(resume.metadata?.wordCount || 0).toLocaleString()} words
                        </span>
                        <span className="flex items-center gap-1">
                            {resume.metadata?.pageCount || 1} pages
                        </span>
                    </div>
                </div>
                {isEditing && !readOnly && (
                    <div className="flex gap-2">
                        <button
                            type="button"
                            onClick={onCancel}
                            disabled={saving}
                            className="px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                        >
                            Cancel
                        </button>
                        <button
                            type="button"
                            onClick={handleSave}
                            disabled={saving}
                            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2 disabled:opacity-50"
                        >
                            {saving ? <FaSpinner className="animate-spin" size={16} /> : <FaSave size={16} />}
                            {saving ? "Saving..." : "Save Changes"}
                        </button>
                    </div>
                )}
            </div>
            {saveError && (
                <p className="p-3 rounded-lg bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400" role="alert">
                    {saveError}
                </p>
            )}

            {/* Personal Details */}
            <SectionCard title="Personal Details" icon={<FaMapMarkerAlt size={20} />} defaultOpen={true}>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {isEditing ? (
                        <>
                            <EditableField
                                label="Full Name"
                                value={data.personalDetails.fullName}
                                onChange={v => updateField("personalDetails", "fullName", v)}
                                disabled={readOnly}
                            />
                            <EditableField
                                label="Headline / Target Role"
                                value={data.personalDetails.headline}
                                onChange={v => updateField("personalDetails", "headline", v)}
                                disabled={readOnly}
                            />
                            <EditableField
                                label="Location"
                                value={data.personalDetails.location}
                                onChange={v => updateField("personalDetails", "location", v)}
                                disabled={readOnly}
                            />
                            <EditableField
                                label="Phone"
                                value={data.personalDetails.phone}
                                onChange={v => updateField("personalDetails", "phone", v)}
                                type="tel"
                                disabled={readOnly}
                            />
                            <EditableField
                                label="Email"
                                value={data.personalDetails.email}
                                onChange={v => updateField("personalDetails", "email", v)}
                                type="email"
                                disabled={readOnly}
                            />
                            <EditableField
                                label="Portfolio URL"
                                value={data.personalDetails.portfolioUrl}
                                onChange={v => updateField("personalDetails", "portfolioUrl", v)}
                                type="url"
                                disabled={readOnly}
                            />
                            <EditableTextarea
                                label="Bio"
                                value={data.personalDetails.bio}
                                onChange={v => updateField("personalDetails", "bio", v)}
                                rows={3}
                                disabled={readOnly}
                                className="md:col-span-2"
                            />
                        </>
                    ) : (
                        <>
                            {data.personalDetails.fullName && (
                                <div className="flex items-center gap-2">
                                    <FaMapMarkerAlt className="text-gray-400" size={18} />
                                    <span className="font-medium text-gray-900 dark:text-white">{data.personalDetails.fullName}</span>
                                </div>
                            )}
                            {data.personalDetails.headline && (
                                <div className="flex items-center gap-2">
                                    <FaBriefcase className="text-gray-400" size={18} />
                                    <span className="text-gray-700 dark:text-gray-300">{data.personalDetails.headline}</span>
                                </div>
                            )}
                            {data.personalDetails.location && (
                                <div className="flex items-center gap-2">
                                    <FaMapMarkerAlt className="text-gray-400" size={18} />
                                    <span className="text-gray-700 dark:text-gray-300">{data.personalDetails.location}</span>
                                </div>
                            )}
                            {data.personalDetails.phone && (
                                <div className="flex items-center gap-2">
                                    <FaPhone className="text-gray-400" size={18} />
                                    <span className="text-gray-700 dark:text-gray-300">{data.personalDetails.phone}</span>
                                </div>
                            )}
                            {data.personalDetails.email && (
                                <div className="flex items-center gap-2">
                                    <FaEnvelope className="text-gray-400" size={18} />
                                    <span className="text-gray-700 dark:text-gray-300">{data.personalDetails.email}</span>
                                </div>
                            )}
                            {data.personalDetails.portfolioUrl && (
                                <div className="flex items-center gap-2">
                                    <FaGlobe className="text-gray-400" size={18} />
                                    <a href={data.personalDetails.portfolioUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline dark:text-blue-400">
                                        {data.personalDetails.portfolioUrl}
                                    </a>
                                </div>
                            )}
                            {data.personalDetails.bio && (
                                <div className="md:col-span-2 mt-2">
                                    <p className="text-gray-700 dark:text-gray-300">{data.personalDetails.bio}</p>
                                </div>
                            )}
                            {!Object.values(data.personalDetails).some(v => v) && (
                                <p className="text-gray-400 dark:text-gray-500 col-span-2">No personal details extracted</p>
                            )}
                        </>
                    )}
                </div>
            </SectionCard>

            {/* Links */}
            <SectionCard title="Profiles & Links" icon={<FaLinkedin size={20} />} defaultOpen={true}>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {isEditing ? (
                        <>
                            <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                                <h4 className="font-medium text-gray-900 dark:text-white mb-3 flex items-center gap-2">
                                    <FaGithub className="text-gray-600" /> GitHub Profile
                                </h4>
                                <EditableField
                                    label="Username"
                                    value={data.githubProfile.username}
                                    onChange={v => updateField("githubProfile", "username", v)}
                                    disabled={readOnly}
                                />
                                <EditableField
                                    label="Profile URL"
                                    value={data.githubProfile.url}
                                    onChange={v => updateField("githubProfile", "url", v)}
                                    type="url"
                                    disabled={readOnly}
                                />
                                <EditableField
                                    label="Featured Stack"
                                    value={data.githubProfile.featuredStack}
                                    onChange={v => updateField("githubProfile", "featuredStack", v)}
                                    disabled={readOnly}
                                />
                                <EditableTextarea
                                    label="Notes"
                                    value={data.githubProfile.notes}
                                    onChange={v => updateField("githubProfile", "notes", v)}
                                    rows={2}
                                    disabled={readOnly}
                                />
                            </div>
                            <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                                <h4 className="font-medium text-gray-900 dark:text-white mb-3 flex items-center gap-2">
                                    <FaLinkedin className="text-blue-600" /> LinkedIn Profile
                                </h4>
                                <EditableField
                                    label="Profile URL"
                                    value={data.linkedinProfile.url}
                                    onChange={v => updateField("linkedinProfile", "url", v)}
                                    type="url"
                                    disabled={readOnly}
                                />
                                <EditableField
                                    label="Headline"
                                    value={data.linkedinProfile.headline}
                                    onChange={v => updateField("linkedinProfile", "headline", v)}
                                    disabled={readOnly}
                                />
                                <EditableTextarea
                                    label="Summary"
                                    value={data.linkedinProfile.summary}
                                    onChange={v => updateField("linkedinProfile", "summary", v)}
                                    rows={2}
                                    disabled={readOnly}
                                />
                            </div>
                        </>
                    ) : (
                        <>
                            {(data.githubProfile.username || data.githubProfile.url) && (
                                <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                                    <h4 className="font-medium text-gray-900 dark:text-white mb-3 flex items-center gap-2">
                                        <FaGithub className="text-gray-600" /> GitHub Profile
                                    </h4>
                                    {data.githubProfile.username && (
                                        <p className="text-gray-700 dark:text-gray-300 mb-1">
                                            <strong>Username:</strong> {data.githubProfile.username}
                                        </p>
                                    )}
                                    {data.githubProfile.url && (
                                        <p className="text-gray-700 dark:text-gray-300 mb-1">
                                            <strong>URL:</strong>
                                            <a href={data.githubProfile.url} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline dark:text-blue-400 ml-1">
                                                {data.githubProfile.url}
                                            </a>
                                        </p>
                                    )}
                                    {data.githubProfile.featuredStack && (
                                        <p className="text-gray-700 dark:text-gray-300 mb-1">
                                            <strong>Stack:</strong> {data.githubProfile.featuredStack}
                                        </p>
                                    )}
                                    {data.githubProfile.notes && (
                                        <p className="text-gray-700 dark:text-gray-300 text-sm">
                                            {data.githubProfile.notes}
                                        </p>
                                    )}
                                </div>
                            )}
                            {(data.linkedinProfile.url || data.linkedinProfile.headline) && (
                                <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                                    <h4 className="font-medium text-gray-900 dark:text-white mb-3 flex items-center gap-2">
                                        <FaLinkedin className="text-blue-600" /> LinkedIn Profile
                                    </h4>
                                    {data.linkedinProfile.url && (
                                        <p className="text-gray-700 dark:text-gray-300 mb-1">
                                            <strong>URL:</strong>
                                            <a href={data.linkedinProfile.url} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline dark:text-blue-400 ml-1">
                                                {data.linkedinProfile.url}
                                            </a>
                                        </p>
                                    )}
                                    {data.linkedinProfile.headline && (
                                        <p className="text-gray-700 dark:text-gray-300 mb-1">
                                            <strong>Headline:</strong> {data.linkedinProfile.headline}
                                        </p>
                                    )}
                                    {data.linkedinProfile.summary && (
                                        <p className="text-gray-700 dark:text-gray-300 text-sm">
                                            {data.linkedinProfile.summary}
                                        </p>
                                    )}
                                </div>
                            )}
                            {!data.githubProfile.username && !data.githubProfile.url && !data.linkedinProfile.url && !data.linkedinProfile.headline && (
                                <p className="text-gray-400 dark:text-gray-500 col-span-2">No profile links extracted</p>
                            )}
                        </>
                    )}
                </div>
            </SectionCard>

            {/* Education */}
            <ArrayEditor
                title="Education"
                icon={<FaUniversity size={20} />}
                items={data.education}
                onChange={arr => setData(prev => ({ ...prev, education: arr }))}
                renderItem={renderEducation}
                renderEmpty={emptyEducation}
                createItem={() => ({ degree: "", institution: "", branch: "", startDate: "", endDate: "", graduationYear: "", score: "", currentlyStudying: false })}
                disabled={readOnly || !isEditing}
                addButtonLabel="Add Education"
            />

            {/* Skills */}
            <ArrayEditor
                title="Skills"
                icon={<FaCode size={20} />}
                items={data.skills}
                onChange={arr => setData(prev => ({ ...prev, skills: arr }))}
                renderItem={renderSkill}
                renderEmpty={emptySkills}
                createItem={() => ({ name: "", proficiency: "Intermediate", category: "" })}
                disabled={readOnly || !isEditing}
                addButtonLabel="Add Skill"
            />

            {/* Experience */}
            <ArrayEditor
                title="Work Experience"
                icon={<FaBriefcase size={20} />}
                items={data.experience}
                onChange={arr => setData(prev => ({ ...prev, experience: arr }))}
                renderItem={renderExperience}
                renderEmpty={emptyExperience}
                createItem={() => ({ title: "", organization: "", type: "Full-time", startDate: "", endDate: "", currentlyWorking: false, summary: "" })}
                disabled={readOnly || !isEditing}
                addButtonLabel="Add Experience"
            />

            {/* Projects */}
            <ArrayEditor
                title="Projects"
                icon={<FaCode size={20} />}
                items={data.projects}
                onChange={arr => setData(prev => ({ ...prev, projects: arr }))}
                renderItem={renderProject}
                renderEmpty={emptyProjects}
                createItem={() => ({ title: "", organization: "", description: "", techStack: [], liveUrl: "", repoUrl: "", startDate: "", endDate: "", currentlyWorking: false, highlights: [] })}
                disabled={readOnly || !isEditing}
                addButtonLabel="Add Project"
            />

            {/* Certifications */}
            <ArrayEditor
                title="Certifications"
                icon={<FaAward size={20} />}
                items={data.certifications}
                onChange={arr => setData(prev => ({ ...prev, certifications: arr }))}
                renderItem={renderCertification}
                renderEmpty={emptyCertifications}
                createItem={() => ({ name: "", issuer: "", issueDate: "", credentialUrl: "", credentialId: "", expiryDate: "" })}
                disabled={readOnly || !isEditing}
                addButtonLabel="Add Certification"
            />

            {/* Target Roles & Experience Level */}
            <SectionCard title="Career Preferences" icon={<FaChevronRight size={20} />} defaultOpen={true}>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {isEditing ? (
                        <>
                            <div className="md:col-span-2">
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Target Roles</label>
                                <div className="flex flex-wrap gap-2">
                                    {data.targetRoles.map((role, i) => (
                                        <span key={i} className="px-3 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded-full text-sm flex items-center gap-1">
                                            {role}
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    const updated = data.targetRoles.filter((_, idx) => idx !== i);
                                                    setData(prev => ({ ...prev, targetRoles: updated }));
                                                }}
                                                disabled={readOnly}
                                                className="hover:text-blue-500"
                                                aria-label={`Remove ${role}`}
                                            >
                                                ×
                                            </button>
                                        </span>
                                    ))}
                                    <input
                                        type="text"
                                        placeholder="Add target role..."
                                        onKeyDown={(e) => {
                                            if (e.key === "Enter" && e.target.value.trim()) {
                                                setData(prev => ({
                                                    ...prev,
                                                    targetRoles: [...prev.targetRoles, e.target.value.trim()],
                                                }));
                                                e.target.value = "";
                                            }
                                        }}
                                        disabled={readOnly}
                                        className="px-3 py-1 border border-gray-300 dark:border-gray-600 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    />
                                </div>
                            </div>
                            <SelectField
                                label="Experience Level"
                                value={data.experienceLevel}
                                onChange={v => setData(prev => ({ ...prev, experienceLevel: v }))}
                                options={["Fresher", "EntryLevel", "MidLevel", "SeniorLevel"]}
                                disabled={readOnly}
                            />
                        </>
                    ) : (
                        <>
                            {data.targetRoles.length > 0 && (
                                <div className="md:col-span-2">
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Target Roles</label>
                                    <div className="flex flex-wrap gap-2">
                                        {data.targetRoles.map((role, i) => (
                                            <span key={i} className="px-3 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded-full text-sm">
                                                {role}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            )}
                            {data.experienceLevel && (
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Experience Level</label>
                                    <span className="px-3 py-1 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 rounded-full text-sm inline-block">
                                        {data.experienceLevel}
                                    </span>
                                </div>
                            )}
                        </>
                    )}
                </div>
            </SectionCard>
        </div>
    );
};