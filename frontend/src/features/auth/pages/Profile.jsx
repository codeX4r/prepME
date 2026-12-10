import { useState, useEffect } from "react"
import { useAuth } from "../hooks/useAuth.jsx"
import { useNavigate } from "react-router"
import { FaUser, FaGraduationCap, FaCode, FaBriefcase, FaCertificate, FaGithub, FaLinkedin, FaPlus, FaPen, FaTrash, FaSave, FaTimes, FaCheck, FaSpinner } from "react-icons/fa"

const SECTIONS = [
    { id: "personal", label: "Personal", icon: FaUser },
    { id: "education", label: "Education", icon: FaGraduationCap },
    { id: "skills", label: "Skills", icon: FaCode },
    { id: "experience", label: "Experience", icon: FaBriefcase },
    { id: "certifications", label: "Certifications", icon: FaCertificate },
    { id: "github", label: "GitHub", icon: FaGithub },
    { id: "linkedin", label: "LinkedIn", icon: FaLinkedin },
]

const PROFICIENCY_OPTIONS = ["Beginner", "Intermediate", "Advanced"]
const SKILL_CATEGORIES = ["Languages", "Frameworks", "Databases", "Tools", "Cloud", "DevOps", "Other"]
const EXPERIENCE_TYPES = ["Internship", "Full-time", "Freelance", "Project"]

// Helper components (defined at module level to avoid hoisting issues)
const InputField = ({ name, label, type, placeholder, value, onChange, className, extra = {} }) => (
    <div className={className || ""}>
        <label className="block text-xs font-medium text-slate-400 mb-1.5">{label}</label>
        <input
            type={type}
            name={name}
            placeholder={placeholder}
            value={value || ""}
            onChange={onChange}
            className="w-full px-4 py-2.5 rounded-xl bg-slate-800/50 border border-slate-700/50 text-slate-100 placeholder:text-slate-500 focus:border-cyan-400/50 focus:ring-1 focus:ring-cyan-400/30 outline-none transition-colors"
            {...extra}
        />
    </div>
)

const SelectField = ({ name, label, options, value, onChange }) => (
    <div>
        <label className="block text-xs font-medium text-slate-400 mb-1.5">{label}</label>
        <select
            name={name}
            value={value || options[0]}
            onChange={onChange}
            className="w-full px-4 py-2.5 rounded-xl bg-slate-800/50 border border-slate-700/50 text-slate-100 focus:border-cyan-400/50 focus:ring-1 focus:ring-cyan-400/30 outline-none transition-colors appearance-none"
        >
            {options.map(opt => <option key={opt} value={opt}>{opt}</option>)}
        </select>
    </div>
)

const TextareaField = ({ name, label, placeholder, value, onChange, rows, className }) => (
    <div className={className}>
        <label className="block text-xs font-medium text-slate-400 mb-1.5">{label}</label>
        <textarea
            name={name}
            placeholder={placeholder}
            value={value || ""}
            onChange={onChange}
            rows={rows}
            className="w-full px-4 py-2.5 rounded-xl bg-slate-800/50 border border-slate-700/50 text-slate-100 placeholder:text-slate-500 focus:border-cyan-400/50 focus:ring-1 focus:ring-cyan-400/30 outline-none transition-colors resize-none"
        />
    </div>
)

function Profile() {
    const { user, profile, loading: authLoading, fetchProfile, updateProfile, addProfileItem, updateProfileItem, deleteProfileItem } = useAuth()
    const navigate = useNavigate()
    const [activeSection, setActiveSection] = useState("personal")
    const [loading, setLoading] = useState(false)
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState("")
    const [editingItem, setEditingItem] = useState(null)
    const [formData, setFormData] = useState({})
    const [completeness, setCompleteness] = useState(0)

    // Load profile on mount
    useEffect(() => {
        if (user && !profile) {
            fetchProfile().catch(() => {})
        }
    }, [user, profile, fetchProfile])

    // Calculate completeness
    useEffect(() => {
        if (!profile) {
            setCompleteness(0)
            return
        }
        let score = 0
        let maxScore = 0

        // Personal details
        maxScore += 15
        if (profile.personalDetails?.fullName) score += 5
        if (profile.personalDetails?.headline) score += 5
        if (profile.personalDetails?.location) score += 3
        if (profile.personalDetails?.bio) score += 2

        // Education
        maxScore += 15
        if (profile.education?.length > 0) score += 15

        // Skills
        maxScore += 20
        if (profile.skills?.length >= 5) score += 20
        else if (profile.skills?.length > 0) score += 10

        // Experience
        maxScore += 20
        if (profile.experience?.length > 0) score += 20

        // Certifications
        maxScore += 10
        if (profile.certifications?.length > 0) score += 10

        // GitHub
        maxScore += 10
        if (profile.githubProfile?.username || profile.githubProfile?.url) score += 10

        // LinkedIn
        maxScore += 10
        if (profile.linkedinProfile?.url) score += 10

        setCompleteness(Math.round((score / maxScore) * 100))
    }, [profile])

    // Reset form when section changes
    useEffect(() => {
        setFormData(getInitialFormData(activeSection))
        setEditingItem(null)
    }, [activeSection])

    const getInitialFormData = (section) => {
        switch (section) {
            case "personal":
                return {
                    fullName: profile?.personalDetails?.fullName || "",
                    headline: profile?.personalDetails?.headline || "",
                    location: profile?.personalDetails?.location || "",
                    phone: profile?.personalDetails?.phone || "",
                    portfolioUrl: profile?.personalDetails?.portfolioUrl || "",
                    bio: profile?.personalDetails?.bio || "",
                }
            case "github":
                return {
                    username: profile?.githubProfile?.username || "",
                    url: profile?.githubProfile?.url || "",
                    featuredStack: profile?.githubProfile?.featuredStack || "",
                    notes: profile?.githubProfile?.notes || "",
                }
            case "linkedin":
                return {
                    url: profile?.linkedinProfile?.url || "",
                    headline: profile?.linkedinProfile?.headline || "",
                    summary: profile?.linkedinProfile?.summary || "",
                }
            case "education":
                return { degree: "", branch: "", institution: "", startDate: "", endDate: "", graduationYear: "", score: "", currentlyStudying: false }
            case "skills":
                return { name: "", proficiency: "Beginner", category: "" }
            case "experience":
                return { title: "", organization: "", type: "Full-time", startDate: "", endDate: "", currentlyWorking: false, summary: "" }
            case "certifications":
                return { name: "", issuer: "", issueDate: "", credentialUrl: "", credentialId: "", expiryDate: "" }
            default:
                return {}
        }
    }

    const handleInputChange = (e) => {
        const { name, value, type, checked } = e.target
        setFormData(prev => ({ ...prev, [name]: type === "checkbox" ? checked : value }))
    }

    const handleSavePersonal = async () => {
        setSaving(true)
        setError("")
        try {
            await updateProfile({ personalDetails: formData })
            setError("Saved successfully!")
            setTimeout(() => setError(""), 3000)
        } catch (err) {
            setError(err.response?.data?.message || "Failed to save")
        } finally {
            setSaving(false)
        }
    }

    const handleSaveGithub = async () => {
        setSaving(true)
        setError("")
        try {
            await updateProfile({ githubProfile: formData })
            setError("Saved successfully!")
            setTimeout(() => setError(""), 3000)
        } catch (err) {
            setError(err.response?.data?.message || "Failed to save")
        } finally {
            setSaving(false)
        }
    }

    const handleSaveLinkedin = async () => {
        setSaving(true)
        setError("")
        try {
            await updateProfile({ linkedinProfile: formData })
            setError("Saved successfully!")
            setTimeout(() => setError(""), 3000)
        } catch (err) {
            setError(err.response?.data?.message || "Failed to save")
        } finally {
            setSaving(false)
        }
    }

    const handleAddItem = async (section) => {
        setSaving(true)
        setError("")
        try {
            await addProfileItem(section, formData)
            setFormData(getInitialFormData(section))
            setError("Added successfully!")
            setTimeout(() => setError(""), 3000)
        } catch (err) {
            setError(err.response?.data?.message || "Failed to add")
        } finally {
            setSaving(false)
        }
    }

    const handleUpdateItem = async (section, itemId) => {
        setSaving(true)
        setError("")
        try {
            await updateProfileItem(section, itemId, formData)
            setEditingItem(null)
            setError("Updated successfully!")
            setTimeout(() => setError(""), 3000)
        } catch (err) {
            setError(err.response?.data?.message || "Failed to update")
        } finally {
            setSaving(false)
        }
    }

    const handleDeleteItem = async (section, itemId) => {
        if (!window.confirm("Delete this item?")) return
        setSaving(true)
        setError("")
        try {
            await deleteProfileItem(section, itemId)
            setError("Deleted successfully!")
            setTimeout(() => setError(""), 3000)
        } catch (err) {
            setError(err.response?.data?.message || "Failed to delete")
        } finally {
            setSaving(false)
        }
    }

    const startEdit = (section, item) => {
        setEditingItem({ section, id: item._id })
        setFormData(item)
    }

    const renderSection = () => {
        switch (activeSection) {
            case "personal":
                return renderPersonal()
            case "github":
                return renderGithub()
            case "linkedin":
                return renderLinkedin()
            case "education":
                return renderArraySection("education", "Education", ["degree", "institution", "branch", "graduationYear"])
            case "skills":
                return renderArraySection("skills", "Skill", ["name", "proficiency", "category"])
            case "experience":
                return renderArraySection("experience", "Experience", ["title", "organization", "type", "startDate", "endDate"])
            case "certifications":
                return renderArraySection("certifications", "Certification", ["name", "issuer", "issueDate"])
            default:
                return null
        }
    }

    const renderPersonal = () => (
        <div className="space-y-4 max-w-2xl">
            <div className="grid gap-4 sm:grid-cols-2">
                <InputField name="fullName" label="Full Name" type="text" placeholder="John Doe" value={formData.fullName} onChange={handleInputChange} />
                <InputField name="headline" label="Headline / Target Role" type="text" placeholder="Senior Frontend Engineer" value={formData.headline} onChange={handleInputChange} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
                <InputField name="location" label="Location" type="text" placeholder="San Francisco, CA" value={formData.location} onChange={handleInputChange} />
                <InputField name="phone" label="Phone" type="tel" placeholder="+1 (555) 123-4567" value={formData.phone} onChange={handleInputChange} />
            </div>
            <InputField name="portfolioUrl" label="Portfolio / Website" type="url" placeholder="https://yourportfolio.com" value={formData.portfolioUrl} onChange={handleInputChange} />
            <TextareaField name="bio" label="Bio / Summary" placeholder="Brief professional summary..." value={formData.bio} onChange={handleInputChange} rows={4} />
            <div className="pt-4">
                <button
                    onClick={handleSavePersonal}
                    disabled={saving}
                    className="w-full sm:w-auto px-6 py-2.5 rounded-xl font-semibold text-sm transition-colors bg-linear-to-r from-cyan-500 to-blue-600 text-white hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                    {saving ? <FaSpinner className="animate-spin" size={16} /> : <FaSave size={16} />} Save Personal Details
                </button>
            </div>
        </div>
    )

    const renderGithub = () => (
        <div className="space-y-4 max-w-2xl">
            <div className="grid gap-4 sm:grid-cols-2">
                <InputField name="username" label="GitHub Username" type="text" placeholder="johndoe" value={formData.username} onChange={handleInputChange} />
                <InputField name="url" label="GitHub Profile URL" type="url" placeholder="https://github.com/johndoe" value={formData.url} onChange={handleInputChange} />
            </div>
            <InputField name="featuredStack" label="Featured Stack" type="text" placeholder="React, Node.js, TypeScript, PostgreSQL" value={formData.featuredStack} onChange={handleInputChange} />
            <TextareaField name="notes" label="Notes" placeholder="Additional notes about your GitHub..." value={formData.notes} onChange={handleInputChange} rows={3} />
            <div className="pt-4">
                <button
                    onClick={handleSaveGithub}
                    disabled={saving}
                    className="w-full sm:w-auto px-6 py-2.5 rounded-xl font-semibold text-sm transition-colors bg-linear-to-r from-cyan-500 to-blue-600 text-white hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                    {saving ? <FaSpinner className="animate-spin" size={16} /> : <FaSave size={16} />} Save GitHub Profile
                </button>
            </div>
        </div>
    )

    const renderLinkedin = () => (
        <div className="space-y-4 max-w-2xl">
            <InputField name="url" label="LinkedIn Profile URL" type="url" placeholder="https://linkedin.com/in/johndoe" value={formData.url} onChange={handleInputChange} />
            <InputField name="headline" label="LinkedIn Headline" type="text" placeholder="Senior Frontend Engineer at TechCorp" value={formData.headline} onChange={handleInputChange} />
            <TextareaField name="summary" label="Summary" placeholder="Professional summary from LinkedIn..." value={formData.summary} onChange={handleInputChange} rows={4} />
            <div className="pt-4">
                <button
                    onClick={handleSaveLinkedin}
                    disabled={saving}
                    className="w-full sm:w-auto px-6 py-2.5 rounded-xl font-semibold text-sm transition-colors bg-linear-to-r from-cyan-500 to-blue-600 text-white hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                    {saving ? <FaSpinner className="animate-spin" size={16} /> : <FaSave size={16} />} Save LinkedIn Profile
                </button>
            </div>
        </div>
    )

    const renderArraySection = (section, singular, displayFields) => {
        const items = profile?.[section] || []
        return (
            <div className="space-y-4">
                <div className="flex items-center justify-between">
                    <h3 className="text-lg font-semibold text-slate-100">{singular}s</h3>
                    {!editingItem && (
                        <button
                            onClick={() => { setFormData(getInitialFormData(section)); setEditingItem(null); }}
                            className="px-4 py-2 rounded-xl font-semibold text-sm transition-colors bg-linear-to-r from-cyan-500 to-blue-600 text-white hover:opacity-90 flex items-center gap-2"
                        >
                            <FaPlus size={16} /> Add {singular}
                        </button>
                    )}
                </div>

                {editingItem && editingItem.section === section && (
                    <div className="rounded-xl border border-cyan-500/30 bg-cyan-500/5 p-4 space-y-4 animate-fade-in">
                        {renderFormFields(section)}
                        <div className="flex gap-2 pt-2">
                            <button
                                onClick={() => handleUpdateItem(section, editingItem.id)}
                                disabled={saving}
                                className="px-4 py-2 rounded-xl font-semibold text-sm transition-colors bg-emerald-500 text-white hover:opacity-90 disabled:opacity-50 flex items-center gap-2"
                            >
                                {saving ? <FaSpinner className="animate-spin" size={16} /> : <FaCheck size={16} />} Update
                            </button>
                            <button
                                onClick={() => setEditingItem(null)}
                                className="px-4 py-2 rounded-xl font-semibold text-sm transition-colors bg-slate-700 text-slate-300 hover:bg-slate-600 flex items-center gap-2"
                            >
                                <FaTimes size={16} /> Cancel
                            </button>
                        </div>
                    </div>
                )}

                {items.length === 0 && !editingItem && (
                    <div className="text-center py-8 rounded-xl border border-dashed border-slate-700/50 bg-slate-800/30">
                        <p className="text-slate-500 mb-4">No {section} added yet</p>
                        <button
                            onClick={() => { setFormData(getInitialFormData(section)); setEditingItem(null); }}
                            className="px-4 py-2 rounded-xl font-semibold text-sm transition-colors bg-linear-to-r from-cyan-500 to-blue-600 text-white hover:opacity-90"
                        >
                            <FaPlus size={16} /> Add {singular}
                        </button>
                    </div>
                )}

                <div className="space-y-3">
                    {items.map(item => (
                        <div key={item._id} className="rounded-xl border border-slate-700/50 bg-slate-800/50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="flex-1 min-w-0 space-y-1">
                                {displayFields.map(field => (
                                    <p key={field} className="text-sm text-slate-300 truncate">
                                        <span className="font-medium text-slate-100">{fieldLabel(field)}:</span> {formatValue(item, field)}
                                    </p>
                                ))}
                            </div>
                            <div className="flex gap-2 shrink-0">
                                <button
                                    onClick={() => startEdit(section, item)}
                                    className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:bg-slate-700 hover:text-white transition-colors flex items-center gap-1"
                                >
                                    <FaPen size={12} /> Edit
                                </button>
                                <button
                                    onClick={() => handleDeleteItem(section, item._id)}
                                    className="px-3 py-1.5 rounded-lg text-xs font-medium text-red-400 hover:bg-red-500/10 hover:text-red-300 transition-colors flex items-center gap-1"
                                >
                                    <FaTrash size={12} /> Delete
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        )
    }

    const renderFormFields = (section) => {
        switch (section) {
            case "education":
                return (
                    <div className="grid gap-4 sm:grid-cols-2">
                        <InputField name="degree" label="Degree *" type="text" placeholder="Bachelor of Technology" value={formData.degree} onChange={handleInputChange} />
                        <InputField name="branch" label="Branch / Specialization" type="text" placeholder="Computer Science" value={formData.branch} onChange={handleInputChange} />
                        <InputField name="institution" label="Institution *" type="text" placeholder="University Name" value={formData.institution} onChange={handleInputChange} />
                        <InputField name="graduationYear" label="Graduation Year" type="number" placeholder="2024" value={formData.graduationYear} onChange={handleInputChange} extra={{ min: 1950, max: 2100 }} />
                        <InputField name="startDate" label="Start Date" type="date" placeholder="" value={formData.startDate} onChange={handleInputChange} />
                        <InputField name="endDate" label="End Date" type="date" placeholder="" value={formData.endDate} onChange={handleInputChange} />
                        <InputField name="score" label="Score (CGPA/%)" type="text" placeholder="8.5/10" value={formData.score} onChange={handleInputChange} />
                        <label className="flex items-center gap-2 sm:col-span-2">
                            <input
                                type="checkbox"
                                name="currentlyStudying"
                                checked={formData.currentlyStudying}
                                onChange={handleInputChange}
                                className="w-4 h-4 rounded border-slate-600 text-cyan-500 focus:ring-cyan-500"
                            />
                            <span className="text-sm text-slate-300">Currently Studying</span>
                        </label>
                    </div>
                )
            case "skills":
                return (
                    <div className="grid gap-4 sm:grid-cols-3">
                        <InputField name="name" label="Skill Name *" type="text" placeholder="React" value={formData.name} onChange={handleInputChange} />
                        <SelectField name="proficiency" label="Proficiency" options={PROFICIENCY_OPTIONS} value={formData.proficiency} onChange={handleInputChange} />
                        <SelectField name="category" label="Category" options={SKILL_CATEGORIES} value={formData.category} onChange={handleInputChange} />
                    </div>
                )
            case "experience":
                return (
                    <div className="grid gap-4 sm:grid-cols-2">
                        <InputField name="title" label="Title / Role *" type="text" placeholder="Senior Frontend Engineer" value={formData.title} onChange={handleInputChange} />
                        <InputField name="organization" label="Organization *" type="text" placeholder="TechCorp Inc." value={formData.organization} onChange={handleInputChange} />
                        <SelectField name="type" label="Type" options={EXPERIENCE_TYPES} value={formData.type} onChange={handleInputChange} />
                        <InputField name="startDate" label="Start Date *" type="date" placeholder="" value={formData.startDate} onChange={handleInputChange} />
                        <InputField name="endDate" label="End Date" type="date" placeholder="" value={formData.endDate} onChange={handleInputChange} />
                        <label className="flex items-center gap-2 sm:col-span-2">
                            <input
                                type="checkbox"
                                name="currentlyWorking"
                                checked={formData.currentlyWorking}
                                onChange={handleInputChange}
                                className="w-4 h-4 rounded border-slate-600 text-cyan-500 focus:ring-cyan-500"
                            />
                            <span className="text-sm text-slate-300">Currently Working Here</span>
                        </label>
                        <TextareaField name="summary" label="Summary / Impact" placeholder="Key achievements, technologies used, impact..." value={formData.summary} onChange={handleInputChange} rows={4} className="sm:col-span-2" />
                    </div>
                )
            case "certifications":
                return (
                    <div className="grid gap-4 sm:grid-cols-2">
                        <InputField name="name" label="Certification Name *" type="text" placeholder="AWS Solutions Architect" value={formData.name} onChange={handleInputChange} />
                        <InputField name="issuer" label="Issuer *" type="text" placeholder="Amazon Web Services" value={formData.issuer} onChange={handleInputChange} />
                        <InputField name="issueDate" label="Issue Date *" type="date" placeholder="" value={formData.issueDate} onChange={handleInputChange} />
                        <InputField name="expiryDate" label="Expiry Date" type="date" placeholder="" value={formData.expiryDate} onChange={handleInputChange} />
                        <InputField name="credentialId" label="Credential ID" type="text" placeholder="ABC123XYZ" value={formData.credentialId} onChange={handleInputChange} />
                        <InputField name="credentialUrl" label="Credential URL" type="url" placeholder="https://credly.com/..." value={formData.credentialUrl} onChange={handleInputChange} />
                    </div>
                )
            default:
                return null
        }
    }

    const fieldLabel = (field) => {
        const labels = {
            degree: "Degree", institution: "Institution", branch: "Branch",
            graduationYear: "Grad Year", startDate: "Start", endDate: "End",
            score: "Score", name: "Name", proficiency: "Proficiency",
            category: "Category", title: "Title", organization: "Organization",
            type: "Type", issuer: "Issuer", issueDate: "Issued", expiryDate: "Expires",
            credentialId: "Credential ID", credentialUrl: "Credential URL"
        }
        return labels[field] || field
    }

    const formatValue = (item, field) => {
        if (field === "startDate" || field === "endDate" || field === "issueDate" || field === "expiryDate") {
            return item[field] ? new Date(item[field]).toLocaleDateString() : "—"
        }
        return item[field] || "—"
    }

    if (authLoading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-950">
                <FaSpinner className="animate-spin text-cyan-400" size={32} />
            </div>
        )
    }

    if (!user) {
        navigate("/auth", { replace: true })
        return null
    }

    return (
        <div className="min-h-screen bg-slate-950 text-slate-100">
            <style>{`
                @keyframes fade-in {
                    from { opacity: 0; transform: translateY(-8px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                .animate-fade-in { animation: fade-in 0.2s ease-out; }
            `}</style>

            {/* Header */}
            <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur-sm sticky top-0 z-10">
                <div className="mx-auto max-w-6xl px-4 py-4 sm:px-6 lg:px-8">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                        <div className="flex items-center gap-3">
                            <button
                                onClick={() => navigate("/prepME")}
                                className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                                aria-label="Back to dashboard"
                            >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7"/></svg>
                            </button>
                            <div>
                                <h1 className="text-xl font-bold tracking-tight">Profile</h1>
                                <p className="text-xs text-slate-500">Manage your professional profile</p>
                            </div>
                        </div>
                        {/* Completeness indicator */}
                        <div className="flex items-center gap-3">
                            <div className="hidden sm:block w-32 h-2 bg-slate-800 rounded-full overflow-hidden">
                                <div className="h-full bg-linear-to-r from-cyan-500 to-blue-600 transition-all duration-500" style={{ width: `${completeness}%` }} />
                            </div>
                            <span className="text-sm font-mono text-cyan-400">{completeness}% complete</span>
                        </div>
                    </div>
                </div>
            </header>

            {/* Section Navigation */}
            <nav className="border-b border-slate-800 bg-slate-900/50 sticky top-16 z-10" aria-label="Profile sections">
                <div className="mx-auto max-w-6xl px-4 overflow-x-auto">
                    <div className="flex gap-1 min-w-max py-2" role="tablist">
                        {SECTIONS.map(section => (
                            <button
                                key={section.id}
                                role="tab"
                                aria-selected={activeSection === section.id}
                                onClick={() => setActiveSection(section.id)}
                                className={`whitespace-nowrap px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200 flex items-center gap-2 ${activeSection === section.id
                                    ? "bg-cyan-500/15 border border-cyan-500/30 text-cyan-300"
                                    : "text-slate-400 hover:bg-slate-800/50 hover:text-slate-200"}`}
                            >
                                <section.icon size={16} aria-hidden="true" />
                                {section.label}
                            </button>
                        ))}
                    </div>
                </div>
            </nav>

            {/* Content */}
            <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
                {error && (
                    <div className="mb-6 rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-100 flex items-center gap-2 animate-fade-in">
                        <FaSpinner className="animate-spin" size={16} />
                        {error}
                    </div>
                )}

                <div className="animate-fade-in">
                    {renderSection()}
                </div>
            </main>
        </div>
    )
}

export default Profile