const express = require("express")
const rateLimit = require("express-rate-limit")

const authUser = require("../middleware/auth.middleware.js")
const uploadResume = require("../middleware/file.middleware.js")
const { validate, interviewReportSchema, roadmapProgressSchema } = require("../middleware/validation.middleware.js")

const interviewController = require("../controller/interview.controller.js")


const interviewRouter = express.Router()

// Stricter rate limiter for AI report generation
const aiReportLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 10, // limit each IP to 10 AI reports per hour
    message: { message: "AI report generation limit reached, please try again later." },
    standardHeaders: true,
    legacyHeaders: false,
})

/**
 * @route POST/api/resume
 * @description generate new interview report on the basis of user self description, resume pdf & job description
 * @access private
 */
interviewRouter.post("/resume", authUser, aiReportLimiter, uploadResume.single("resume"), validate(interviewReportSchema), interviewController.generateReportInterviewController)

/**
 * @route GET /api/interview/report/:interviewId
 * @description get interview report by interview id
 * @access private
 */
interviewRouter.get('/report/:interviewId', authUser, interviewController.getInterviewReportById)

/**
 * @route GET /api/interview
 * @description get all interview reports of loggedIn user
 * @access private
 */
interviewRouter.get("/", authUser, interviewController.getAllInterviewReports)

/**
 * @route PATCH /api/interview/report/:interviewId/roadmap/:day
 * @description update roadmap task progress for a given day
 * @access private
 */
interviewRouter.patch('/report/:interviewId/roadmap/:day', authUser, validate(roadmapProgressSchema), interviewController.updateRoadmapProgress)

module.exports = interviewRouter