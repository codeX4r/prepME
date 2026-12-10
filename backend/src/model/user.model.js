const mongoose = require("mongoose")

// --- Sub-schemas for profile sections ---

const personalDetailsSchema = new mongoose.Schema({
    fullName: { type: String, trim: true },
    headline: { type: String, trim: true }, // target role / professional headline
    location: { type: String, trim: true },
    phone: { type: String, trim: true },
    portfolioUrl: { type: String, trim: true },
    bio: { type: String, trim: true, maxlength: 500 },
}, { _id: false })

const educationSchema = new mongoose.Schema({
    degree: { type: String, required: true, trim: true },
    branch: { type: String, trim: true }, // specialization
    institution: { type: String, required: true, trim: true },
    startDate: { type: Date },
    endDate: { type: Date },
    graduationYear: { type: Number },
    score: { type: String, trim: true }, // CGPA / percentage
    currentlyStudying: { type: Boolean, default: false },
}, { _id: true })

const skillSchema = new mongoose.Schema({
    name: { type: String, required: true, trim: true },
    proficiency: {
        type: String,
        enum: ["Beginner", "Intermediate", "Advanced"],
        default: "Beginner"
    },
    category: { type: String, trim: true }, // Languages, Frameworks, Databases, Tools, etc.
}, { _id: true })

const experienceSchema = new mongoose.Schema({
    title: { type: String, required: true, trim: true },
    organization: { type: String, required: true, trim: true },
    type: {
        type: String,
        enum: ["Internship", "Full-time", "Freelance", "Project"],
        required: true
    },
    startDate: { type: Date, required: true },
    endDate: { type: Date },
    currentlyWorking: { type: Boolean, default: false },
    summary: { type: String, trim: true }, // impact / description
}, { _id: true })

const certificationSchema = new mongoose.Schema({
    name: { type: String, required: true, trim: true },
    issuer: { type: String, required: true, trim: true },
    issueDate: { type: Date, required: true },
    credentialUrl: { type: String, trim: true },
    credentialId: { type: String, trim: true },
    expiryDate: { type: Date },
}, { _id: true })

const githubProfileSchema = new mongoose.Schema({
    username: { type: String, trim: true },
    url: { type: String, trim: true },
    featuredStack: { type: String, trim: true }, // e.g., "React, Node.js, TypeScript"
    notes: { type: String, trim: true },
}, { _id: false })

const linkedInProfileSchema = new mongoose.Schema({
    url: { type: String, trim: true },
    headline: { type: String, trim: true },
    summary: { type: String, trim: true },
}, { _id: false })


const userSchema = new mongoose.Schema({
    provider: {
        type: String,
        enum: ["local", "google"],
        default: "local"
    },
    username: {
        type: String,
        unique: [true, "username already taken"],
        required: true,
        trim: true
    },
    email: {
        type: String,
        unique: [true, "Account already taken"],
        required: true,
        trim: true,
        lowercase: true
    },
    isEmailVerified: {
        type: Boolean,
        default: false
    },
    emailVerificationToken: String,
    emailVerificationExpiry: Date,
    password: {
        type: String,
        required: function () { return this.provider === "local" }
    },
    isVerified: {
        type: Boolean,
        default: false
    },
    avatar: {
        type: String,
        required: false
    },
    googleID: {
        type: String,
        default: null
    },
    refreshToken: {
        type: String,
        default: null
    },
    resetToken: String,
    resetTokenExpires: Date,


    // Enhanced user profile
    profile: {
        // Personal Details
        personalDetails: { type: personalDetailsSchema, default: () => ({}) },

        // Education
        education: { type: [educationSchema], default: [] },

        // Skills
        skills: { type: [skillSchema], default: [] },

        // Experience
        experience: { type: [experienceSchema], default: [] },

        // Certifications
        certifications: { type: [certificationSchema], default: [] },

        // GitHub Profile
        githubProfile: { type: githubProfileSchema, default: () => ({}) },

        // LinkedIn Profile
        linkedinProfile: { type: linkedInProfileSchema, default: () => ({}) },

        // Legacy fields (for backward compatibility)
        targetRoles: [String],
        expierenceLevel: {
            type: String,
            enum: ["Fresher", "EntryLevel", "MidLevel", "SeniorLevel"]
        },
        githubUrl: String,
        linkedinUrl: String,
        portfolioUrl: String
    }
}, { timestamps: true });

const userModel = mongoose.model("User", userSchema)
module.exports = userModel