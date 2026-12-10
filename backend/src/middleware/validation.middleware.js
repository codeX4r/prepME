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
            return res.status(400).json({
                success: false,
                message: error.errors[0].message,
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
}