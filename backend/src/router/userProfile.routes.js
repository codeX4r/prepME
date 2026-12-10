const express = require("express")
const userProfileRouter = express.Router()
const authMiddleware = require('../middleware/auth.middleware')
const userProfile = require('../controller/userProfile.controller')
const { validate } = require('../middleware/validation.middleware.js')
const { z } = require('zod')

const updateProfileSchema = z.object({
    body: z.object({
        targetRoles: z.array(z.string()).optional(),
        experienceLevel: z.enum(["Fresher", "EntryLevel", "MidLevel", "SeniorLevel"]).optional(),
        githubUrl: z.string().url().optional().nullable(),
        linkedinUrl: z.string().url().optional().nullable(),
        portfolioUrl: z.string().url().optional().nullable(),
    }),
})

userProfileRouter.get("/profile", authMiddleware, userProfile.getProfile)
userProfileRouter.patch("/profile", authMiddleware, validate(updateProfileSchema), userProfile.updateProfile)

module.exports = userProfileRouter