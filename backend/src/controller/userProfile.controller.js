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
        const updateData = req.body

        // Build $set object dynamically
        const setData = {}

        // Personal Details
        if (updateData.personalDetails) {
            Object.keys(updateData.personalDetails).forEach(key => {
                setData[`profile.personalDetails.${key}`] = updateData.personalDetails[key]
            })
        }

        // GitHub Profile
        if (updateData.githubProfile) {
            Object.keys(updateData.githubProfile).forEach(key => {
                setData[`profile.githubProfile.${key}`] = updateData.githubProfile[key]
            })
        }

        // LinkedIn Profile
        if (updateData.linkedinProfile) {
            Object.keys(updateData.linkedinProfile).forEach(key => {
                setData[`profile.linkedinProfile.${key}`] = updateData.linkedinProfile[key]
            })
        }

        // Legacy fields
        if (updateData.targetRoles) setData["profile.targetRoles"] = Array.isArray(updateData.targetRoles) ? updateData.targetRoles : [updateData.targetRoles]
        if (updateData.experienceLevel) setData["profile.experienceLevel"] = updateData.experienceLevel
        if (updateData.githubUrl !== undefined) setData["profile.githubUrl"] = updateData.githubUrl
        if (updateData.linkedinUrl !== undefined) setData["profile.linkedinUrl"] = updateData.linkedinUrl
        if (updateData.portfolioUrl !== undefined) setData["profile.portfolioUrl"] = updateData.portfolioUrl

        // Handle array replacements for education, skills, experience, certifications
        if (updateData.education) setData["profile.education"] = updateData.education
        if (updateData.skills) setData["profile.skills"] = updateData.skills
        if (updateData.experience) setData["profile.experience"] = updateData.experience
        if (updateData.certifications) setData["profile.certifications"] = updateData.certifications

        const user = await userModel.findByIdAndUpdate(
            userId,
            { $set: setData },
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

// Add a single item to an array section (education, skills, experience, certifications)
async function addProfileItem(req, res) {
    try {
        const userId = req.user.id
        const { section, item } = req.body

        const validSections = ["education", "skills", "experience", "certifications"]
        if (!validSections.includes(section)) {
            return res.status(400).json({
                success: false,
                message: "Invalid section"
            })
        }

        const user = await userModel.findByIdAndUpdate(
            userId,
            { $push: { [`profile.${section}`]: item } },
            { new: true, runValidators: true }
        ).select("profile")

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            })
        }

        return res.status(201).json({
            success: true,
            message: `${section.slice(0, -1)} added successfully`,
            profile: user.profile
        })
    } catch (error) {
        console.error("addProfileItem error:", error)
        return res.status(500).json({
            success: false,
            message: "Failed to add item"
        })
    }
}

// Update a single item in an array section
async function updateProfileItem(req, res) {
    try {
        const userId = req.user.id
        const { section, itemId } = req.params
        const item = req.body

        const validSections = ["education", "skills", "experience", "certifications"]
        if (!validSections.includes(section)) {
            return res.status(400).json({
                success: false,
                message: "Invalid section"
            })
        }

        const user = await userModel.findByIdAndUpdate(
            userId,
            { $set: { [`profile.${section}.$[elem]`]: item } },
            {
                new: true,
                runValidators: true,
                arrayFilters: [{ "elem._id": itemId }]
            }
        ).select("profile")

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found or item not found"
            })
        }

        return res.status(200).json({
            success: true,
            message: `${section.slice(0, -1)} updated successfully`,
            profile: user.profile
        })
    } catch (error) {
        console.error("updateProfileItem error:", error)
        return res.status(500).json({
            success: false,
            message: "Failed to update item"
        })
    }
}

// Delete a single item from an array section
async function deleteProfileItem(req, res) {
    try {
        const userId = req.user.id
        const { section, itemId } = req.params

        const validSections = ["education", "skills", "experience", "certifications"]
        if (!validSections.includes(section)) {
            return res.status(400).json({
                success: false,
                message: "Invalid section"
            })
        }

        const user = await userModel.findByIdAndUpdate(
            userId,
            { $pull: { [`profile.${section}`]: { _id: itemId } } },
            { new: true }
        ).select("profile")

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            })
        }

        return res.status(200).json({
            success: true,
            message: `${section.slice(0, -1)} deleted successfully`,
            profile: user.profile
        })
    } catch (error) {
        console.error("deleteProfileItem error:", error)
        return res.status(500).json({
            success: false,
            message: "Failed to delete item"
        })
    }
}

// Get profile summary for AI report generation (opt-in, minimal fields)
async function getProfileSummary(req, res) {
    try {
        const user = await userModel
            .findById(req.user.id)
            .select("profile.personalDetails profile.skills profile.experience profile.education profile.certifications profile.githubProfile profile.linkedinProfile");

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        const { profile } = user
        const summary = {
            headline: profile.personalDetails?.headline,
            bio: profile.personalDetails?.bio,
            skills: profile.skills?.map(s => ({
                name: s.name,
                proficiency: s.proficiency,
                category: s.category
            })) || [],
            experience: profile.experience?.map(e => ({
                title: e.title,
                organization: e.organization,
                type: e.type,
                startDate: e.startDate,
                endDate: e.endDate,
                currentlyWorking: e.currentlyWorking,
                summary: e.summary
            })) || [],
            education: profile.education?.map(e => ({
                degree: e.degree,
                branch: e.branch,
                institution: e.institution,
                graduationYear: e.graduationYear,
                score: e.score
            })) || [],
            certifications: profile.certifications?.map(c => ({
                name: c.name,
                issuer: c.issuer,
                issueDate: c.issueDate
            })) || [],
            github: profile.githubProfile ? {
                username: profile.githubProfile.username,
                featuredStack: profile.githubProfile.featuredStack
            } : null,
            linkedin: profile.linkedinProfile ? {
                headline: profile.linkedinProfile.headline
            } : null
        }

        return res.status(200).json({
            success: true,
            profileSummary: summary
        })
    } catch (error) {
        console.error("getProfileSummary error:", error)
        return res.status(500).json({
            success: false,
            message: "Failed to fetch profile summary"
        })
    }
}

module.exports = {
    getProfile,
    updateProfile,
    addProfileItem,
    updateProfileItem,
    deleteProfileItem,
    getProfileSummary
}