const { Router } = require('express')
const rateLimit = require('express-rate-limit')

const authRouter = Router()

const authController = require("../controller/auth.controller.js")
const authMiddleware = require("../middleware/auth.middleware.js")
const { validate, registerSchema, loginSchema, googleLoginSchema } = require("../middleware/validation.middleware.js")

// Stricter rate limiter for auth operations
const authOperationLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 20, // limit each IP to 20 requests per windowMs
    message: { message: "Too many requests, please try again later." },
    standardHeaders: true,
    legacyHeaders: false,
})

authRouter.post("/register", validate(registerSchema), authController.registerUserController)
authRouter.post("/login", validate(loginSchema), authController.loginUserController)
authRouter.post("/logout", authOperationLimiter, authMiddleware, authController.logoutUserController)
authRouter.get("/get-me", authMiddleware, authController.getMeController)
authRouter.post("/google", validate(googleLoginSchema), authController.googleLoginController)
authRouter.post("/refresh-token", authOperationLimiter, authController.refreshTokenController)


module.exports = authRouter