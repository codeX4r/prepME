const express = require("express")
const cookieParser = require("cookie-parser")
const cors = require("cors")
const helmet = require("helmet")
const rateLimit = require("express-rate-limit")
const app = express()

const authRouter = require("./router/auth.routes.js")
const interviewRouter = require("./router/interview.routes.js")
const emailRouter = require('./router/email.routes.js')
const userProfileRouter = require("./router/userProfile.routes.js")
const resumeRouter = require("./router/resume.routes.js")

const clientOrigin = process.env.CLIENT_URL

app.disable("x-powered-by")

if (process.env.NODE_ENV === "production") {
    app.set("trust proxy", 1)
}

// Global rate limiter
const globalLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // limit each IP to 100 requests per windowMs
    message: { message: "Too many requests, please try again later." },
    standardHeaders: true,
    legacyHeaders: false,
})

// Stricter rate limiter for auth endpoints
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 20, // limit each IP to 20 auth requests per windowMs
    message: { message: "Too many authentication attempts, please try again later." },
    standardHeaders: true,
    legacyHeaders: false,
})

// Stricter rate limiter for AI report generation
const aiReportLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 10, // limit each IP to 10 AI reports per hour
    message: { message: "AI report generation limit reached, please try again later." },
    standardHeaders: true,
    legacyHeaders: false,
})

app.use(express.json({ limit: "10kb" }))
app.use(helmet())

app.use(
    cors({
        origin: clientOrigin,
        credentials: true
    })
)

app.use(cookieParser())

// Apply global rate limiting
app.use(globalLimiter)

app.use("/api/auth", authLimiter, authRouter)
app.use("/api/interview", interviewRouter)
app.use("/api/email", emailRouter)
app.use("/api/user", userProfileRouter)
app.use("/api/resume", resumeRouter)

app.use((req, res) => {
    res.status(404).json({ message: "Route not found." })
})

app.use((err, req, res, next) => {
    console.error("Unhandled server error:", err)
    res.status(err.status || 500).json({ message: "Internal server error." })
})

module.exports = app
