const express = require("express");
const rateLimit = require('express-rate-limit')

const emailController = require("../controller/emailController.controller.js")
const { validate, emailVerificationSchema, forgotPasswordSchema, resetPasswordSchema } = require("../middleware/validation.middleware.js")

const emailRouter = express.Router();

// Rate limiting for email operations to prevent abuse
const emailRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 5, // limit each IP to 5 email requests per windowMs
    message: { success: false, message: "Too many email requests. Please try again later." },
    standardHeaders: true,
    legacyHeaders: false,
})

emailRouter.get("/verify-email/:token", validate(emailVerificationSchema), emailController.verifyEmailToken)

emailRouter.post("/forgot-password", emailRateLimiter, validate(forgotPasswordSchema), emailController.forgotPassword)

emailRouter.post("/forgot-password/:token", emailRateLimiter, validate(resetPasswordSchema), emailController.resetPasswordToken)

module.exports = emailRouter;