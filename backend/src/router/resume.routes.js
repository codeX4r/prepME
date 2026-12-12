const express = require("express")
const rateLimit = require("express-rate-limit")

const authUser = require("../middleware/auth.middleware.js")
const { uploadResume, validateResumeFile } = require("../middleware/resumeUpload.middleware.js")
const { validate, resumeUploadSchema, resumeUpdateSchema, resumeIdParamSchema, resumeTrackQuerySchema } = require("../middleware/validation.middleware.js")

const resumeController = require("../controller/resume.controller.js")

const resumeRouter = express.Router()

// Rate limiter for resume uploads
const uploadLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 20, // limit each IP to 20 uploads per hour
    message: { success: false, message: "Resume upload limit reached, please try again later." },
    standardHeaders: true,
    legacyHeaders: false,
})

// Rate limiter for resume operations
const resumeLimiter = rateLimit({
    windowMs: 60 * 1000, // 1 minute
    max: 60, // limit each IP to 60 requests per minute
    message: { success: false, message: "Too many requests, please slow down." },
    standardHeaders: true,
    legacyHeaders: false,
})

/**
 * @route POST /api/resume
 * @description Upload and parse a new resume version
 * @access private
 */
resumeRouter.post(
    "/",
    authUser,
    uploadLimiter,
    uploadResume.single("resume"),
    validateResumeFile,
    validate(resumeUploadSchema),
    resumeController.uploadResumeController
)

/**
 * @route GET /api/resume
 * @description List all resume versions for the user, optionally filtered by track
 * @access private
 */
resumeRouter.get(
    "/",
    authUser,
    resumeLimiter,
    validate(resumeTrackQuerySchema),
    resumeController.listResumeVersionsController
)

/**
 * @route GET /api/resume/:resumeId
 * @description Get a specific resume version by ID
 * @access private
 */
resumeRouter.get(
    "/:resumeId",
    authUser,
    resumeLimiter,
    validate(resumeIdParamSchema),
    resumeController.getResumeVersionController
)

/**
 * @route PATCH /api/resume/:resumeId
 * @description Update parsed resume data (manual corrections)
 * @access private
 */
resumeRouter.patch(
    "/:resumeId",
    authUser,
    resumeLimiter,
    validate(resumeUpdateSchema),
    resumeController.updateParsedDataController
)

/**
 * @route POST /api/resume/:resumeId/activate
 * @description Activate a resume version (deactivates others in the same track)
 * @access private
 */
resumeRouter.post(
    "/:resumeId/activate",
    authUser,
    resumeLimiter,
    validate(resumeIdParamSchema),
    resumeController.activateResumeVersionController
)

/**
 * @route DELETE /api/resume/:resumeId
 * @description Delete a resume version
 * @access private
 */
resumeRouter.delete(
    "/:resumeId",
    authUser,
    resumeLimiter,
    validate(resumeIdParamSchema),
    resumeController.deleteResumeVersionController
)

/**
 * @route GET /api/resume/:resumeId/history
 * @description Get analysis history for a resume version
 * @access private
 */
resumeRouter.get(
    "/:resumeId/history",
    authUser,
    resumeLimiter,
    validate(resumeIdParamSchema),
    resumeController.getAnalysisHistoryController
)

/**
 * @route POST /api/resume/:resumeId/reparse
 * @description Re-parse a resume with updated AI model
 * @access private
 */
resumeRouter.post(
    "/:resumeId/reparse",
    authUser,
    uploadLimiter,
    validate(resumeIdParamSchema),
    resumeController.reparseResumeController
)

module.exports = resumeRouter