const { PDFParse } = require("pdf-parse")

const interviewReportModel = require("../model/interviewReport.model.js")
const generateInterviewReport = require("../services/ai.service.js")
const { applySkillGapReduction } = require("../utils/skillUtils.js")

const MAX_JOB_DESCRIPTION_LENGTH = 5000
const MAX_SELF_DESCRIPTION_LENGTH = 1000

/**
 * Extracts plain text from a PDF buffer using pdf-parse v2's class-based API.
 * Always destroys the parser instance to release worker resources.
 */
const extractTextFromPdf = async (buffer) => {
    const parser = new PDFParse({ data: buffer })
    try {
        const result = await parser.getText()
        return result.text || ""
    } finally {
        await parser.destroy()
    }
}

const normalizePreparationPlan = (plan) => {
    if (!plan || typeof plan !== "object") {
        return { day: undefined, focus: undefined, task: undefined }
    }

    const tasks = Array.isArray(plan.tasks) ? plan.tasks.filter(Boolean) : []

    return {
        day: plan.day,
        focus: plan.focus,
        task: plan.task || tasks.join(", ") || undefined
    }
}

const normalizeInterviewReportData = (interviewReportByAi = {}) => {
    return {
        ...interviewReportByAi,
        technicalQuestion: Array.isArray(interviewReportByAi.technicalQuestions)
            ? interviewReportByAi.technicalQuestions
            : [],
        behavioralQuestion: Array.isArray(interviewReportByAi.behavioralQuestions)
            ? interviewReportByAi.behavioralQuestions
            : [],
        skillGap: Array.isArray(interviewReportByAi.skillGaps)
            ? interviewReportByAi.skillGaps
            : [],
        preparationPlan: Array.isArray(interviewReportByAi.preparationPlan)
            ? interviewReportByAi.preparationPlan.map(normalizePreparationPlan)
            : []
    }
}

const validateInterviewRequest = ({ jobDescription, selfDescription }) => {
    if (!jobDescription || typeof jobDescription !== "string" || !jobDescription.trim()) {
        return "Job description is required."
    }
    if (jobDescription.trim().length > MAX_JOB_DESCRIPTION_LENGTH) {
        return `Job description must be under ${MAX_JOB_DESCRIPTION_LENGTH} characters.`
    }
    if (selfDescription && typeof selfDescription === "string" && selfDescription.trim().length > MAX_SELF_DESCRIPTION_LENGTH) {
        return `Self description must be under ${MAX_SELF_DESCRIPTION_LENGTH} characters.`
    }
    return ""
}

const MAX_FILE_SIZE = 10 * 1024 * 1024 // 10MB

const generateReportInterviewController = async (req, res) => {
    try {
        const resume = req.file
        const { selfDescription = "", jobDescription = "" } = req.body

        const validationError = validateInterviewRequest({ jobDescription, selfDescription })
        if (validationError) {
            return res.status(400).json({ message: validationError })
        }

        if (!resume) {
            return res.status(400).json({ message: "Resume file is required." })
        }

        // Validate file size
        if (resume.size > MAX_FILE_SIZE) {
            return res.status(400).json({ message: "Resume file is too large. Maximum size is 10MB." })
        }

        // Only PDF supported for AI report generation
        if (resume.mimetype !== "application/pdf") {
            return res.status(400).json({ message: "Only PDF resumes are supported for interview report generation." })
        }

        let resumeText
        try {
            resumeText = await extractTextFromPdf(resume.buffer)
        } catch (error) {
            console.error("Resume parsing failed:", error)
            return res.status(400).json({
                message: "Unable to process the resume. Please upload a valid PDF file."
            })
        }

        if (!resumeText.trim()) {
            return res.status(400).json({
                message: "Unable to extract text from the resume. Please upload a valid PDF."
            })
        }

        let interviewReportByAi
        try {
            interviewReportByAi = await generateInterviewReport({
                resume: resumeText,
                selfDescription,
                jobDescription
            })
        } catch (error) {
            console.error("AI report generation failed:", error)
            return res.status(502).json({
                message: "Unable to generate interview report at this time. Please try again later."
            })
        }

        const normalizedInterviewReport = normalizeInterviewReportData(interviewReportByAi)

        const interviewReport = await interviewReportModel.create({
            user: req.user.id,
            resume: resumeText,
            selfDescription,
            jobDescription,
            ...normalizedInterviewReport
        })

        return res.status(201).json({
            message: "Interview report generated successfully",
            interviewReport
        })
    } catch (error) {
        console.error("generateReportInterviewController error:", error)
        return res.status(500).json({ message: "Failed to generate interview report due to server error." })
    }
}

const getInterviewReportById = async (req, res) => {
    try {
        const { interviewId } = req.params

        const interviewReport = await interviewReportModel.findOne({ _id: interviewId, user: req.user.id })

        if (!interviewReport) {
            return res.status(404).json({ message: "Interview report not found." })
        }

        return res.status(200).json({
            message: "Report fetched successfully",
            interviewReport
        })
    } catch (error) {
        console.error("getInterviewReportById error:", error)
        return res.status(500).json({ message: "Failed to fetch the interview report." })
    }
}

const getAllInterviewReports = async (req, res) => {
    try {
        const interviewReports = await interviewReportModel
            .find({ user: req.user.id })
            .sort({ createdAt: -1 })
            .select("-resume -selfDescription -jobDescription -__v -technicalQuestion -behavioralQuestion -skillGap -preparationPlan")

        return res.status(200).json({ interviewReports })
    } catch (error) {
        console.error("getAllInterviewReports error:", error)
        return res.status(500).json({ message: "Failed to fetch interview reports." })
    }
}

const updateRoadmapProgress = async (req, res) => {
    try {
        const { interviewId, day } = req.params
        const { status, completedAt, estimatedTime } = req.body

        const interviewReport = await interviewReportModel.findOne({ _id: interviewId, user: req.user.id })

        if (!interviewReport) {
            return res.status(404).json({ message: "Interview report not found." })
        }

        const planIndex = interviewReport.preparationPlan.findIndex(
            (p) => String(p.day) === String(day) || p.day === Number(day)
        )

        if (planIndex === -1) {
            return res.status(404).json({ message: "Roadmap day not found." })
        }

        const planItem = interviewReport.preparationPlan[planIndex]
        const currentStatus = planItem.status

        // Once a task is completed, it cannot be reverted.
        if (currentStatus === "completed" && status && status !== "completed") {
            return res.status(400).json({ message: "Completed roadmap days cannot be undone." })
        }

        // Enforce sequential completion: if attempting to mark this day completed,
        // ensure the previous day's task (if it exists) is completed first.
        if (status === "completed" && currentStatus !== "completed") {
            const prev = interviewReport.preparationPlan.find((p) => Number(p.day) === Number(planItem.day) - 1)
            if (prev && prev.status !== "completed") {
                return res.status(400).json({ message: "Complete previous day before marking this day completed." })
            }
        }

        if (status) planItem.status = status
        if (completedAt) planItem.completedAt = new Date(completedAt)
        if (typeof estimatedTime !== "undefined") planItem.estimatedTime = estimatedTime

        if (status === "completed" && currentStatus !== "completed") {
            interviewReport.skillGap = applySkillGapReduction(planItem, interviewReport.skillGap)
        }

        await interviewReport.save()

        return res.status(200).json({ message: "Roadmap progress updated", interviewReport })
    } catch (error) {
        console.error("updateRoadmapProgress error:", error)
        return res.status(500).json({ message: "Failed to update roadmap progress." })
    }
}

module.exports = {
    generateReportInterviewController,
    getInterviewReportById,
    getAllInterviewReports,
    updateRoadmapProgress
}