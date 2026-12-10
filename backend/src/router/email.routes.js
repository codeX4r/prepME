const express = require("express");
const emailController = require("../controller/emailController.controller.js")
const { validate, emailVerificationSchema, forgotPasswordSchema, resetPasswordSchema } = require("../middleware/validation.middleware.js")

const emailRouter = express.Router();

emailRouter.get("/verify-email/:token", validate(emailVerificationSchema), emailController.verifyEmailToken)

emailRouter.post("/forgot-password", validate(forgotPasswordSchema), emailController.forgotPassword)

emailRouter.post("/forgot-password/:token", validate(resetPasswordSchema), emailController.VerifyforgotPasswordToken)

module.exports = emailRouter;