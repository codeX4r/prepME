const ResumeVersion = require("../model/resumeVersion.model.js")
const { parseResumeDeterministic } = require("../services/resumeParser.service.js")
const { uploadResume, validateResumeFile } = require("../middleware/resumeUpload.middleware.js")
const { validate, resumeUpdateSchema } = require("../middleware/validation.middleware.js")

const TRACKS = ["target", "master", "optimized"]
const EXPERIENCE_TYPES = ["Internship", "Full-time", "Freelance", "Project"]

const sanitizeDate = (value) => {
    if (value === undefined || value === null || value === "") return undefined
    const date = value instanceof Date ? value : new Date(value)
    return Number.isNaN(date.getTime()) ? undefined : date
}

const sanitizeUrl = (value) => {
    if (typeof value !== "string" || !value.trim()) return ""
    const candidate = /^[a-z][a-z\d+.-]*:\/\//i.test(value.trim()) ? value.trim() : `https://${value.trim()}`
    try {
        const url = new URL(candidate)
        return ["http:", "https:"].includes(url.protocol)
            && (url.hostname.includes(".") || url.hostname === "localhost")
            ? url.toString()
            : ""
    } catch {
        return ""
    }
}

const sanitizeParsedData = (data) => {
    if (!data || typeof data !== "object") return data
    const sanitized = { ...data }
    const experience = Array.isArray(sanitized.experience) ? sanitized.experience : []
    const legacyProjects = experience.filter((entry) => entry.type === "Project")
    if (Array.isArray(sanitized.experience)) {
        sanitized.experience = experience.filter((entry) => entry.type !== "Project").map((entry) => ({
            ...entry,
            type: EXPERIENCE_TYPES.includes(entry.type) ? entry.type : "Full-time",
            currentlyWorking: Boolean(entry.currentlyWorking),
            startDate: sanitizeDate(entry.startDate),
            endDate: entry.currentlyWorking ? undefined : sanitizeDate(entry.endDate),
        }))
    }
    if (Array.isArray(sanitized.projects) || legacyProjects.length > 0) {
        const projects = Array.isArray(sanitized.projects) ? sanitized.projects : []
        const projectKey = (project) => {
            const title = project.title?.trim().toLowerCase()
            const startDate = sanitizeDate(project.startDate)
            return title ? `${title}|${startDate?.toISOString().slice(0, 10) || ""}` : ""
        }
        const projectKeys = new Set(projects.map(projectKey).filter(Boolean))
        const migratedProjects = legacyProjects
            .filter((entry) => entry.title && !projectKeys.has(projectKey(entry)))
            .map((entry) => ({
                title: entry.title,
                organization: entry.organization,
                description: entry.summary,
                startDate: entry.startDate,
                endDate: entry.endDate,
                currentlyWorking: entry.currentlyWorking,
                techStack: [],
                liveUrl: "",
                repoUrl: "",
                highlights: entry.summary ? entry.summary.split(/\r?\n/).filter(Boolean) : [],
            }))
        sanitized.projects = [...projects, ...migratedProjects].map((project) => ({
            ...project,
            currentlyWorking: Boolean(project.currentlyWorking),
            startDate: sanitizeDate(project.startDate),
            endDate: project.currentlyWorking ? undefined : sanitizeDate(project.endDate),
            liveUrl: sanitizeUrl(project.liveUrl),
            repoUrl: sanitizeUrl(project.repoUrl),
            techStack: Array.isArray(project.techStack)
                ? project.techStack.map((item) => String(item).trim()).filter(Boolean)
                : [],
            highlights: Array.isArray(project.highlights)
                ? project.highlights.map((item) => String(item).trim()).filter(Boolean)
                : [],
        }))
    }
    return sanitized
}

const uploadResumeController = async (req, res) => {
    try {
        const { track = "target" } = req.body
        const userId = req.user.id

        if (!TRACKS.includes(track)) {
            return res.status(400).json({ success: false, message: "Invalid track. Must be one of: target, master, optimized" })
        }

        if (!req.file) {
            return res.status(400).json({ success: false, message: "No resume file provided." })
        }

        const { buffer, mimetype, originalname, size } = req.file
        const fileHash = req.fileHash

        // Check for duplicate file hash in the same track
        const existing = await ResumeVersion.findOne({ userId, track, fileHash })
        if (existing) {
            return res.status(409).json({
                success: false,
                message: "This resume file already exists in this track.",
                resumeVersion: existing,
            })
        }

        // Parse the resume with the deterministic engine
        let parseResult
        try {
            parseResult = await parseResumeDeterministic(buffer, mimetype)
        } catch (parseError) {
            console.error("Resume parsing failed:", parseError)
            const isUnreadable = parseError.message === "EMPTY_DOCUMENT" || /invalid|corrupt|central directory|password/i.test(parseError.message)
            return res.status(isUnreadable ? 422 : 500).json({
                success: false,
                message: isUnreadable
                    ? "Unable to read the resume file. It may be empty, corrupted, or password-protected. Please upload a valid PDF or DOCX."
                    : "Failed to parse resume. Please try again later.",
            })
        }

        const { parsedData, rawText, parseMeta } = parseResult

        const VALID_LEVELS = ["Fresher", "EntryLevel", "MidLevel", "SeniorLevel"]

        if (parsedData && !VALID_LEVELS.includes(parsedData.experienceLevel)) {
            delete parsedData.experienceLevel;
        }

        // Seed the initial parse audit into analysis history
        const initialAudit = {
            extractedAt: new Date(),
            modelVersion: "deterministic-parser-v1",
            confidence: parseMeta.confidence,
            sectionsExtracted: parseMeta.sectionsExtracted,
            warnings: parseMeta.parseWarnings,
            analysisType: "initial_parse_audit",
            trackAffinity: parseMeta.trackAffinity,
        }

        // Create new resume version
        const resumeVersion = await ResumeVersion.create({
            userId,
            track,
            originalFileName: originalname,
            originalMimeType: mimetype,
            fileSize: size,
            fileHash,
            parsedData: sanitizeParsedData(parsedData),
            rawText,
            fileBuffer: buffer,
            parseStatus: parseMeta.parseStatus,
            parseWarnings: parseMeta.parseWarnings,
            analysisHistory: [initialAudit],
            metadata: parseMeta.metadata,
        })

        // Automatically activate the new version (per spec)
        await resumeVersion.activate()

        return res.status(201).json({
            success: true,
            message: "Resume uploaded and parsed successfully.",
            resumeVersion,
        })
    } catch (error) {
        if (error.name === "ValidationError" || error.name === "CastError") {
            return res.status(400).json({
                success: false,
                message: error.message || "Invalid resume data.",
            });
        }
        console.error("uploadResumeController error:", error)
        return res.status(500).json({ success: false, message: "Failed to upload resume due to server error." })
    }
}

const listResumeVersionsController = async (req, res) => {
    try {
        const userId = req.user.id
        const { track } = req.query

        const filter = { userId }
        if (track && TRACKS.includes(track)) {
            filter.track = track
        }

        const resumes = await ResumeVersion.find(filter)
            .sort({ track: 1, version: -1 })
            .select("-rawText -analysisHistory.rawResponse -parsedData.rawText -fileBuffer")

        // Group by track for easier frontend consumption
        const grouped = TRACKS.reduce((acc, t) => {
            acc[t] = resumes.filter(r => r.track === t)
            return acc
        }, {})

        return res.status(200).json({
            success: true,
            resumes: grouped,
            all: resumes,
        })
    } catch (error) {
        console.error("listResumeVersionsController error:", error)
        return res.status(500).json({ success: false, message: "Failed to fetch resume versions." })
    }
}

const getResumeVersionController = async (req, res) => {
    try {
        const userId = req.user.id
        const { resumeId } = req.params

        const resume = await ResumeVersion.findOne({ _id: resumeId, userId })
            .select("-analysisHistory.rawResponse -fileBuffer")

        if (!resume) {
            return res.status(404).json({ success: false, message: "Resume version not found." })
        }

        return res.status(200).json({ success: true, resumeVersion: resume })
    } catch (error) {
        console.error("getResumeVersionController error:", error)
        return res.status(500).json({ success: false, message: "Failed to fetch resume version." })
    }
}

const updateParsedDataController = async (req, res) => {
    try {
        const userId = req.user.id
        const { resumeId } = req.params
        const updates = req.body

        const resume = await ResumeVersion.findOne({ _id: resumeId, userId })
        if (!resume) {
            return res.status(404).json({ success: false, message: "Resume version not found." })
        }

        // Merge updates with existing parsed data
        const mergedData = {
            ...resume.parsedData.toObject(),
            ...updates,
        }

        resume.parsedData = sanitizeParsedData(mergedData)
        resume.analysisHistory.push({
            extractedAt: new Date(),
            modelVersion: "manual-edit",
            confidence: 1,
            sectionsExtracted: Object.keys(updates),
            warnings: [],
        })

        await resume.save()

        return res.status(200).json({
            success: true,
            message: "Parsed resume data updated successfully.",
            resumeVersion: resume,
        })
    } catch (error) {
        if (error.name === "ValidationError" || error.name === "CastError") {
            return res.status(400).json({
                success: false,
                message: error.message || "Invalid resume data.",
            });
        }
        console.error("updateParsedDataController error:", error)
        return res.status(500).json({ success: false, message: "Failed to update parsed resume data." })
    }
}

const activateResumeVersionController = async (req, res) => {
    try {
        const userId = req.user.id
        const { resumeId } = req.params

        const resume = await ResumeVersion.findOne({ _id: resumeId, userId })
        if (!resume) {
            return res.status(404).json({ success: false, message: "Resume version not found." })
        }

        await resume.activate()

        return res.status(200).json({
            success: true,
            message: `Resume version ${resume.version} activated for track "${resume.track}".`,
            resumeVersion: resume,
        })
    } catch (error) {
        console.error("activateResumeVersionController error:", error)
        return res.status(500).json({ success: false, message: "Failed to activate resume version." })
    }
}

const deleteResumeVersionController = async (req, res) => {
    try {
        const userId = req.user.id
        const { resumeId } = req.params

        const resume = await ResumeVersion.findOneAndDelete({ _id: resumeId, userId })
        if (!resume) {
            return res.status(404).json({ success: false, message: "Resume version not found." })
        }

        // If we deleted the active version, activate the latest remaining one in that track
        if (resume.isActive) {
            const nextActive = await ResumeVersion.findOne({ userId, track: resume.track })
                .sort({ version: -1 })
            if (nextActive) {
                await nextActive.activate()
            }
        }

        return res.status(200).json({
            success: true,
            message: "Resume version deleted successfully.",
        })
    } catch (error) {
        console.error("deleteResumeVersionController error:", error)
        return res.status(500).json({ success: false, message: "Failed to delete resume version." })
    }
}

const getAnalysisHistoryController = async (req, res) => {
    try {
        const userId = req.user.id
        const { resumeId } = req.params

        const resume = await ResumeVersion.findOne({ _id: resumeId, userId })
            .select("analysisHistory track version originalFileName")

        if (!resume) {
            return res.status(404).json({ success: false, message: "Resume version not found." })
        }

        return res.status(200).json({
            success: true,
            analysisHistory: resume.analysisHistory,
            track: resume.track,
            version: resume.version,
            originalFileName: resume.originalFileName,
        })
    } catch (error) {
        console.error("getAnalysisHistoryController error:", error)
        return res.status(500).json({ success: false, message: "Failed to fetch analysis history." })
    }
}

const reparseResumeController = async (req, res) => {
    try {
        const userId = req.user.id
        const { resumeId } = req.params

        const resume = await ResumeVersion.findOne({ _id: resumeId, userId })
        if (!resume) {
            return res.status(404).json({ success: false, message: "Resume version not found." })
        }

        // Re-parse using the stored fileBuffer
        if (!resume.fileBuffer) {
            return res.status(400).json({
                success: false,
                message: "No file data available for re-parsing. Please re-upload the file.",
            })
        }

        const parseResult = await parseResumeDeterministic(resume.fileBuffer, resume.originalMimeType)
        const { parsedData, rawText, parseMeta } = parseResult

        resume.parsedData = sanitizeParsedData(parsedData)
        resume.rawText = rawText
        resume.metadata = parseMeta.metadata
        resume.parseStatus = parseMeta.parseStatus
        resume.parseWarnings = parseMeta.parseWarnings
        resume.analysisHistory.push({
            extractedAt: new Date(),
            modelVersion: "deterministic-parser-v1",
            confidence: parseMeta.confidence,
            sectionsExtracted: parseMeta.sectionsExtracted,
            warnings: parseMeta.parseWarnings,
            analysisType: "reparse_audit",
            trackAffinity: parseMeta.trackAffinity,
        })

        await resume.save()

        return res.status(200).json({
            success: true,
            message: "Resume re-parsed successfully.",
            resumeVersion: resume,
        })
    } catch (error) {
        console.error("reparseResumeController error:", error)
        return res.status(500).json({ success: false, message: "Failed to re-parse resume." })
    }
}

module.exports = {
    uploadResumeController,
    listResumeVersionsController,
    getResumeVersionController,
    updateParsedDataController,
    activateResumeVersionController,
    deleteResumeVersionController,
    getAnalysisHistoryController,
    reparseResumeController,
    uploadResume,
    validateResumeFile,
}