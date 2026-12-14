const { z } = require("zod")

// Validation schemas
const registerSchema = z.object({
    body: z.object({
        username: z.string().min(3, "Username must be at least 3 characters").trim(),
        email: z.string().email("Please enter a valid email address").trim().toLowerCase(),
        password: z.string().min(8, "Password must be at least 8 characters"),
    }),
})

const loginSchema = z.object({
    body: z.object({
        email: z.string().email("Please enter a valid email address").trim().toLowerCase(),
        password: z.string().min(1, "Password is required"),
    }),
})

const googleLoginSchema = z.object({
    body: z.object({
        code: z.string().min(1, "Authorization code is required"),
    }),
})

const interviewReportSchema = z.object({
    body: z.object({
        jobDescription: z.string().min(1, "Job description is required").max(5000, "Job description must be under 5000 characters"),
        selfDescription: z.string().max(1000, "Self description must be under 1000 characters").optional(),
    }),
})

const roadmapProgressSchema = z.object({
    params: z.object({
        interviewId: z.string().min(1),
        day: z.string().min(1),
    }),
    body: z.object({
        status: z.enum(["not-started", "in-progress", "completed"]).optional(),
        completedAt: z.string().datetime().optional(),
        estimatedTime: z.number().int().min(0).optional(),
    }),
})

const emailVerificationSchema = z.object({
    params: z.object({
        token: z.string().min(1, "Token is required"),
    }),
})

const forgotPasswordSchema = z.object({
    body: z.object({
        email: z.string().email("Please enter a valid email address").trim().toLowerCase(),
    }),
})

const resetPasswordSchema = z.object({
    params: z.object({
        token: z.string().min(1, "Token is required"),
    }),
    body: z.object({
        password: z.string().min(8, "Password must be at least 8 characters"),
    }),
})

// --- Profile Validation Schemas ---

const personalDetailsSchema = z.object({
    fullName: z.string().trim().max(100).optional(),
    headline: z.string().trim().max(150).optional(),
    location: z.string().trim().max(100).optional(),
    phone: z.string().trim().max(30).optional(),
    portfolioUrl: z.string().url().optional().nullable(),
    bio: z.string().trim().max(500).optional(),
})

// Accepts yyyy-MM-dd (from <input type="date">) or full ISO datetime.
const dateString = z.string().refine((v) => !Number.isNaN(new Date(v).getTime()), "Invalid date format")

const educationSchema = z.object({
    degree: z.string().trim().min(1, "Degree is required").max(100),
    branch: z.string().trim().max(100).optional(),
    institution: z.string().trim().min(1, "Institution is required").max(150),
    startDate: dateString.optional(),
    endDate: dateString.optional(),
    graduationYear: z.number().int().min(1950).max(2100).optional(),
    score: z.string().trim().max(20).optional(),
    currentlyStudying: z.boolean().optional(),
})

const skillSchema = z.object({
    name: z.string().trim().min(1, "Skill name is required").max(50),
    proficiency: z.enum(["Beginner", "Intermediate", "Advanced"]).default("Beginner"),
    category: z.string().trim().max(50).optional(),
})

const experienceSchema = z.object({
    title: z.string().trim().min(1, "Title is required").max(100),
    organization: z.string().trim().min(1, "Organization is required").max(150),
    type: z.enum(["Internship", "Full-time", "Freelance", "Project"]),
    startDate: dateString,
    endDate: dateString.optional(),
    currentlyWorking: z.boolean().optional(),
    summary: z.string().trim().max(1000).optional(),
})

const certificationSchema = z.object({
    name: z.string().trim().min(1, "Certification name is required").max(150),
    issuer: z.string().trim().min(1, "Issuer is required").max(150),
    issueDate: dateString,
    credentialUrl: z.string().url().optional().nullable(),
    credentialId: z.string().trim().max(100).optional(),
    expiryDate: dateString.optional(),
})

const githubProfileSchema = z.object({
    username: z.string().trim().max(100).optional(),
    url: z.string().url().optional().nullable(),
    featuredStack: z.string().trim().max(200).optional(),
    notes: z.string().trim().max(500).optional(),
})

const linkedinProfileSchema = z.object({
    url: z.string().url().optional().nullable(),
    headline: z.string().trim().max(200).optional(),
    summary: z.string().trim().max(500).optional(),
})

const updateProfileSchema = z.object({
    body: z.object({
        // Personal Details
        personalDetails: personalDetailsSchema.optional(),

        // Education (array operations)
        education: z.array(educationSchema).optional(),

        // Skills (array operations)
        skills: z.array(skillSchema).optional(),

        // Experience (array operations)
        experience: z.array(experienceSchema).optional(),

        // Certifications (array operations)
        certifications: z.array(certificationSchema).optional(),

        // GitHub Profile
        githubProfile: githubProfileSchema.optional(),

        // LinkedIn Profile
        linkedinProfile: linkedinProfileSchema.optional(),

        // Legacy fields (for backward compatibility)
        targetRoles: z.array(z.string()).optional(),
        experienceLevel: z.enum(["Fresher", "EntryLevel", "MidLevel", "SeniorLevel"]).optional(),
        githubUrl: z.string().url().optional().nullable(),
        linkedinUrl: z.string().url().optional().nullable(),
        portfolioUrl: z.string().url().optional().nullable(),
    }),
})

const addProfileItemSchema = z.object({
    body: z.object({
        section: z.enum(["education", "skills", "experience", "certifications"]),
        item: z.union([educationSchema, skillSchema, experienceSchema, certificationSchema]),
    }),
})

const updateProfileItemSchema = z.object({
    params: z.object({
        section: z.enum(["education", "skills", "experience", "certifications"]),
        itemId: z.string().min(1, "Item ID is required"),
    }),
    body: z.union([educationSchema, skillSchema, experienceSchema, certificationSchema]),
})

const deleteProfileItemSchema = z.object({
    params: z.object({
        section: z.enum(["education", "skills", "experience", "certifications"]),
        itemId: z.string().min(1, "Item ID is required"),
    }),
})

// Resume Validation Schemas
const resumeUploadSchema = z.object({
    body: z.object({
        track: z.enum(["target", "master", "optimized"]).default("target"),
    }),
})

const isValidResumeUrl = (value) => {
    try {
        const candidate = /^https?:\/\//i.test(value) ? value : `https://${value}`
        const url = new URL(candidate)
        return ["http:", "https:"].includes(url.protocol)
            && (url.hostname.includes(".") || url.hostname === "localhost")
    } catch {
        return false
    }
}
const resumeUrlSchema = z.union([
    z.string().refine((value) => value === "" || isValidResumeUrl(value), "Invalid URL"),
    z.null(),
]).optional()
const resumeDateString = z.union([z.literal(""), dateString, z.null()]).optional()

const resumeUpdateSchema = z.object({
    params: z.object({
        resumeId: z.string().min(1, "Resume ID is required"),
    }),
    body: z.object({
        personalDetails: z.object({
            fullName: z.string().trim().max(100).optional(),
            headline: z.string().trim().max(150).optional(),
            location: z.string().trim().max(100).optional(),
            phone: z.string().trim().max(30).optional(),
            portfolioUrl: resumeUrlSchema,
            email: z.union([z.string().email(), z.literal("")]).optional(),
            bio: z.string().trim().max(500).optional(),
        }).optional(),
        education: z.array(z.object({
            degree: z.string().trim().max(100).optional(),
            branch: z.string().trim().max(100).optional(),
            institution: z.string().trim().max(150).optional(),
            startDate: resumeDateString,
            endDate: resumeDateString,
            graduationYear: z.union([z.number().int().min(1950).max(2100), z.null()]).optional(),
            score: z.string().trim().max(20).optional(),
            currentlyStudying: z.boolean().optional(),
        })).optional(),
        skills: z.array(z.object({
            name: z.string().trim().max(50).optional(),
            proficiency: z.enum(["Beginner", "Intermediate", "Advanced"]).default("Beginner"),
            category: z.string().trim().max(50).optional(),
        })).optional(),
        experience: z.array(z.object({
            title: z.string().trim().max(100).optional(),
            organization: z.string().trim().max(150).optional(),
            type: z.enum(["Internship", "Full-time", "Freelance", "Project"]).optional(),
            startDate: resumeDateString,
            endDate: resumeDateString,
            currentlyWorking: z.boolean().optional(),
            summary: z.string().trim().max(1000).optional(),
        })).optional(),
        projects: z.array(z.object({
            title: z.string().trim().max(150).optional(),
            organization: z.string().trim().max(150).optional(),
            description: z.string().trim().max(2000).optional(),
            techStack: z.array(z.string().trim().max(60)).optional(),
            liveUrl: resumeUrlSchema,
            repoUrl: resumeUrlSchema,
            startDate: resumeDateString,
            endDate: resumeDateString,
            currentlyWorking: z.boolean().optional(),
            highlights: z.array(z.string().trim().max(500)).optional(),
        })).optional(),
        certifications: z.array(z.object({
            name: z.string().trim().max(150).optional(),
            issuer: z.string().trim().max(150).optional(),
            issueDate: resumeDateString,
            credentialUrl: resumeUrlSchema,
            credentialId: z.string().trim().max(100).optional(),
            expiryDate: resumeDateString,
        })).optional(),
        githubProfile: z.object({
            username: z.string().trim().max(100).optional(),
            url: resumeUrlSchema,
            featuredStack: z.string().trim().max(200).optional(),
            notes: z.string().trim().max(500).optional(),
        }).optional(),
        linkedinProfile: z.object({
            url: resumeUrlSchema,
            headline: z.string().trim().max(200).optional(),
            summary: z.string().trim().max(500).optional(),
        }).optional(),
        targetRoles: z.array(z.string()).optional(),
        experienceLevel: z.union([z.enum(["Fresher", "EntryLevel", "MidLevel", "SeniorLevel"]), z.literal("")]).optional(),
    }),
})

const resumeIdParamSchema = z.object({
    params: z.object({
        resumeId: z.string().min(1, "Resume ID is required"),
    }),
})

const resumeTrackQuerySchema = z.object({
    query: z.object({
        track: z.enum(["target", "master", "optimized"]).optional(),
    }),
})

// Validation middleware factory
const validate = (schema) => async (req, res, next) => {
    try {
        await schema.parseAsync({
            body: req.body,
            query: req.query,
            params: req.params,
        })
        next()
    } catch (error) {
        if (error instanceof z.ZodError) {
            const issues = error.issues || error.errors || []
            return res.status(400).json({
                success: false,
                message: issues[0]?.message || "Validation failed",
            })
        }
        next(error)
    }
}

module.exports = {
    validate,
    registerSchema,
    loginSchema,
    googleLoginSchema,
    interviewReportSchema,
    roadmapProgressSchema,
    emailVerificationSchema,
    forgotPasswordSchema,
    resetPasswordSchema,
    // Profile schemas
    personalDetailsSchema,
    educationSchema,
    skillSchema,
    experienceSchema,
    certificationSchema,
    githubProfileSchema,
    linkedinProfileSchema,
    updateProfileSchema,
    addProfileItemSchema,
    updateProfileItemSchema,
    deleteProfileItemSchema,
    // Resume schemas
    resumeUploadSchema,
    resumeUpdateSchema,
    resumeIdParamSchema,
    resumeTrackQuerySchema,
}