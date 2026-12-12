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

// Stricter rate limiter for getting reports (prevent enumeration attacks)
const reportReadLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 100, // limit each IP to 100 read requests per hour
    message: { message: "Too many requests, please try again later." },
    standardHeaders: true,
    legacyHeaders: false,
})

/**
 * @route POST /api/interview/resume
 * @description generate new interview report on the basis of user self description, resume pdf & job description
 * @access private
 */
interviewRouter.post(
    "/resume",
    authUser,
    aiReportLimiter,
    uploadResume.single("resume"),
    interviewController.generateReportInterviewController
)

/**
 * @route GET /api/interview/report/:interviewId
 * @description get interview report by interview id
 * @access private - IDOR check: user must own the report
 */
interviewRouter.get('/report/:interviewId', authUser, reportReadLimiter, interviewController.getInterviewReportById)

/**
 * @route GET /api/interview
 * @description get all interview reports of loggedIn user
 * @access private
 */
interviewRouter.get("/", authUser, reportReadLimiter, interviewController.getAllInterviewReports)

/**
 * @route PATCH /api/interview/report/:interviewId/roadmap/:day
 * @description update roadmap task progress for a given day
 * @access private - IDOR check: user must own the report
 */
interviewRouter.patch('/report/:interviewId/roadmap/:day', authUser, interviewController.updateRoadmapProgress)

module.exports = interviewRouter