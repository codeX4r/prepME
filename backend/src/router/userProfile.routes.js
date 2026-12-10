const express = require("express")
const userProfileRouter = express.Router()
const authMiddleware = require('../middleware/auth.middleware')
const userProfile = require('../controller/userProfile.controller')
const { validate } = require('../middleware/validation.middleware.js')
const {
    updateProfileSchema,
    addProfileItemSchema,
    updateProfileItemSchema,
    deleteProfileItemSchema
} = require('../middleware/validation.middleware.js')

// Get full profile
userProfileRouter.get("/profile", authMiddleware, userProfile.getProfile)

// Get profile summary for AI (opt-in)
userProfileRouter.get("/profile/summary", authMiddleware, userProfile.getProfileSummary)

// Update profile (full or partial)
userProfileRouter.patch("/profile", authMiddleware, validate(updateProfileSchema), userProfile.updateProfile)

// Add item to array section (education, skills, experience, certifications)
userProfileRouter.post("/profile/item", authMiddleware, validate(addProfileItemSchema), userProfile.addProfileItem)

// Update item in array section
userProfileRouter.patch("/profile/item/:section/:itemId", authMiddleware, validate(updateProfileItemSchema), userProfile.updateProfileItem)

// Delete item from array section
userProfileRouter.delete("/profile/item/:section/:itemId", authMiddleware, validate(deleteProfileItemSchema), userProfile.deleteProfileItem)

module.exports = userProfileRouter