const mongoose = require("mongoose")

const parsedResumeSchema = new mongoose.Schema(
    {
        personalDetails: {
            fullName: { type: String, trim: true },
            headline: { type: String, trim: true },
            location: { type: String, trim: true },
            phone: { type: String, trim: true },
            portfolioUrl: { type: String, trim: true, default: "" },
            email: { type: String, trim: true, lowercase: true },
            bio: { type: String, trim: true, maxlength: 500 },
        },
        education: [{
            degree: { type: String, trim: true },
            branch: { type: String, trim: true },
            institution: { type: String, trim: true },
            startDate: { type: Date },
            endDate: { type: Date },
            graduationYear: { type: Number },
            score: { type: String, trim: true },
            currentlyStudying: { type: Boolean, default: false },
        }],
        skills: [{
            name: { type: String, trim: true },
            proficiency: { type: String, enum: ["Beginner", "Intermediate", "Advanced"], default: "Beginner" },
            category: { type: String, trim: true },
        }],
        experience: [{
            title: { type: String, trim: true },
            organization: { type: String, trim: true },
            type: { type: String, enum: ["Internship", "Full-time", "Freelance", "Project"] },
            startDate: { type: Date },
            endDate: { type: Date },
            currentlyWorking: { type: Boolean, default: false },
            summary: { type: String, trim: true },
        }],
        certifications: [{
            name: { type: String, trim: true },
            issuer: { type: String, trim: true },
            issueDate: { type: Date },
            credentialUrl: { type: String, trim: true },
            credentialId: { type: String, trim: true },
            expiryDate: { type: Date },
        }],
        githubProfile: {
            username: { type: String, trim: true },
            url: { type: String, trim: true },
            featuredStack: { type: String, trim: true },
            notes: { type: String, trim: true },
        },
        linkedinProfile: {
            url: { type: String, trim: true },
            headline: { type: String, trim: true },
            summary: { type: String, trim: true },
        },
        targetRoles: [String],
        experienceLevel: { type: String, enum: ["Fresher", "EntryLevel", "MidLevel", "SeniorLevel"] },
    },
    { _id: false }
)

const analysisHistorySchema = new mongoose.Schema(
    {
        extractedAt: { type: Date, default: Date.now },
        modelVersion: { type: String, default: "gemini-2.5-flash" },
        confidence: { type: Number, min: 0, max: 1 },
        rawResponse: { type: mongoose.Schema.Types.Mixed },
        sectionsExtracted: [String],
        warnings: [String],
    },
    { _id: true }
)

const resumeVersionSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        track: {
            type: String,
            enum: ["target", "master", "optimized"],
            required: true,
            default: "target",
        },
        version: {
            type: Number,
            required: true,
        },
        isActive: {
            type: Boolean,
            default: false,
        },
        originalFileName: { type: String, required: true },
        originalMimeType: { type: String, required: true },
        fileSize: { type: Number, required: true },
        fileHash: { type: String, required: true },
        parsedData: { type: parsedResumeSchema, required: true },
        rawText: { type: String },
        fileBuffer: { type: Buffer, required: true },
        analysisHistory: [analysisHistorySchema],
        metadata: {
            pageCount: { type: Number },
            wordCount: { type: Number },
            language: { type: String },
        },
    },
    { timestamps: true }
)

resumeVersionSchema.index({ userId: 1, track: 1, version: -1 })
resumeVersionSchema.index({ userId: 1, isActive: 1 })

resumeVersionSchema.pre("validate", async function () {
    if (this.isNew && !this.version) {
        const existing = await this.constructor.findOne({ userId: this.userId, track: this.track })
            .sort({ version: -1 })
            .select("version")
        this.version = existing ? existing.version + 1 : 1
    }
})

resumeVersionSchema.methods.activate = async function () {
    await this.constructor.updateMany(
        { userId: this.userId, track: this.track, isActive: true },
        { isActive: false }
    )
    this.isActive = true
    return this.save()
}

const ResumeVersion = mongoose.model("ResumeVersion", resumeVersionSchema)

module.exports = ResumeVersion