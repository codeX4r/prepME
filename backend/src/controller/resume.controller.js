const ResumeVersion = require("../model/resumeVersion.model.js")
const { parseResume } = require("../services/resumeParsing.service.js")
const { uploadResume, validateResumeFile } = require("../middleware/resumeUpload.middleware.js")
const { validate, resumeUpdateSchema } = require("../middleware/validation.middleware.js")

const TRACKS = ["target", "master", "optimized"]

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

        // Parse the resume
        let parseResult
        try {
            parseResult = await parseResume(buffer, mimetype)
        } catch (parseError) {
            console.error("Resume parsing failed:", parseError)
            return res.status(400).json({
                success: false,
                message: parseError.message || "Failed to parse resume. Please ensure it's a valid PDF or DOCX file.",
            })
        }

        const { parsedData, rawText, analysisMetadata, metadata } = parseResult

        // Convert buffer to base64 for storage (Buffer is not serialized by JSON.stringify in responses)
        const fileBufferBase64 = buffer.toString('base64');

        // Create new resume version
        const resumeVersion = await ResumeVersion.create({
            userId,
            track,
            originalFileName: originalname,
            originalMimeType: mimetype,
            fileSize: size,
            fileHash,
            parsedData,
            rawText,
            fileBuffer: buffer,
            analysisHistory: [analysisMetadata],
            metadata,
        })

        return res.status(201).json({
            success: true,
            message: "Resume uploaded and parsed successfully.",
            resumeVersion,
        })
    } catch (error) {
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

        // Validate merged data
        const { validateAndNormalizeParsedData } = require("../services/resumeParsing.service.js")
        const validation = validateAndNormalizeParsedData(mergedData)

        if (!validation.success) {
            return res.status(400).json({ success: false, message: "Invalid parsed data.", errors: validation.errors })
        }

        resume.parsedData = validation.data
        resume.analysisHistory.push({
            extractedAt: new Date(),
            modelVersion: "manual-edit",
            confidence: 1,
            sectionsExtracted: Object.keys(updates),
            warnings: validation.warnings || [],
        })

        await resume.save()

        return res.status(200).json({
            success: true,
            message: "Parsed resume data updated successfully.",
            resumeVersion: resume,
        })
    } catch (error) {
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
        const fileBuffer = resume.fileBuffer || (resume.rawText ? Buffer.from(resume.rawText, 'utf-8') : null);
        if (!fileBuffer) {
            return res.status(400).json({
                success: false,
                message: "No file data available for re-parsing. Please re-upload the file.",
            })
        }

        const parseResult = await parseResume(fileBuffer, resume.originalMimeType)

        // Update the resume with new parsed data
        const { parsedData, rawText, analysisMetadata, metadata } = parseResult
        resume.parsedData = parsedData
        resume.rawText = rawText
        resume.analysisHistory.push(analysisMetadata)
        resume.metadata = metadata
        resume.modelVersion = analysisMetadata.modelVersion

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