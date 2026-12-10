const userModel = require("../model/user.model.js")


async function getProfile(req, res) {
    try {
        const user = await userModel
            .findById(req.user.id)
            .select("profile");

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        return res.status(200).json({
            success: true,
            profile: user.profile
        });

    } catch (error) {
        console.error("getProfile error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch profile"
        });
    }
}

async function updateProfile(req, res) {
    try {
        const userId = req.user.id
        const { targetRoles, experienceLevel, githubUrl, linkedinUrl, portfolioUrl } = req.body

        const allowedExperienceLevels = ["Fresher", "EntryLevel", "MidLevel", "SeniorLevel"]

        if (experienceLevel && !allowedExperienceLevels.includes(experienceLevel)) {
            return res.status(400).json({
                success: false,
                message: "Invalid experience level"
            })
        }

        const updateData = {}
        if (targetRoles) updateData["profile.targetRoles"] = Array.isArray(targetRoles) ? targetRoles : [targetRoles]
        if (experienceLevel) updateData["profile.experienceLevel"] = experienceLevel
        if (githubUrl !== undefined) updateData["profile.githubUrl"] = githubUrl
        if (linkedinUrl !== undefined) updateData["profile.linkedinUrl"] = linkedinUrl
        if (portfolioUrl !== undefined) updateData["profile.portfolioUrl"] = portfolioUrl

        const user = await userModel.findByIdAndUpdate(
            userId,
            { $set: updateData },
            { new: true, runValidators: true }
        ).select("profile")

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            })
        }

        return res.status(200).json({
            success: true,
            message: "Profile updated successfully",
            profile: user.profile
        })
    } catch (error) {
        console.error("updateProfile error:", error)
        return res.status(500).json({
            success: false,
            message: "Failed to update profile"
        })
    }
}

module.exports = {
    getProfile,
    updateProfile
}