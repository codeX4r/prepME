const { Router } = require('express')

const authRouter = Router()

const authController = require("../controller/auth.controller.js")
const authMiddleware = require("../middleware/auth.middleware.js")
const { validate, registerSchema, loginSchema, googleLoginSchema } = require("../middleware/validation.middleware.js")

authRouter.post("/register", validate(registerSchema), authController.registerUserController)
authRouter.post("/login", validate(loginSchema), authController.loginUserController)
authRouter.post("/logout", authController.logoutUserController)
authRouter.get("/get-me", authMiddleware, authController.getMeController)
authRouter.post("/google", validate(googleLoginSchema), authController.googleLoginController)
authRouter.post("/refresh-token", authController.refreshTokenController)


module.exports = authRouter