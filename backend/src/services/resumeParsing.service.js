const { GoogleGenAI, Type } = require("@google/genai")
const mammoth = require("mammoth")
const { PDFParse } = require("pdf-parse")
const { z } = require("zod")

const apiKey = process.env.GEMINI_API_KEY
if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured.")
}

const ai = new GoogleGenAI({ apiKey })

/**
 * Normalizes a URL-like value:
 * - null/undefined/non-string -> null
 * - empty string or placeholders ("N/A", "-", "null") -> null
 * - bare domains ("github.com/user") -> prepend https://
 * - invalid URLs -> null
 */
const normalizeUrl = (value) => {
    if (value === null || value === undefined) return null
    if (typeof value !== "string") return null
    const trimmed = value.trim()
    if (!trimmed || ["n/a", "na", "-", "null", "none", "not available"].includes(trimmed.toLowerCase())) {
        return null
    }
    let candidate = trimmed
    if (!/^https?:\/\//i.test(candidate)) {
        candidate = `https://${candidate}`
    }
    try {
        const url = new URL(candidate)
        if (!url.hostname.includes(".")) return null
        return url.toString()
    } catch {
        return null
    }
}

// Preprocess data to normalize URLs before Zod validation
const normalizeParsedDataUrls = (data) => {
    if (!data || typeof data !== "object") return data
    const normalized = { ...data }
    if (normalized.personalDetails) {
        normalized.personalDetails = { ...normalized.personalDetails, portfolioUrl: normalizeUrl(normalized.personalDetails.portfolioUrl) }
    }
    if (Array.isArray(normalized.certifications)) {
        normalized.certifications = normalized.certifications.map(c => ({ ...c, credentialUrl: normalizeUrl(c?.credentialUrl) }))
    }
    if (normalized.githubProfile) {
        normalized.githubProfile = { ...normalized.githubProfile, url: normalizeUrl(normalized.githubProfile.url) }
    }
    if (normalized.linkedinProfile) {
        normalized.linkedinProfile = { ...normalized.linkedinProfile, url: normalizeUrl(normalized.linkedinProfile.url) }
    }
    return normalized
}

// Zod schema for parsed resume validation
const parsedResumeSchema = z.object({
    personalDetails: z.object({
        fullName: z.string().trim().max(100).optional(),
        headline: z.string().trim().max(150).optional(),
        location: z.string().trim().max(100).optional(),
        phone: z.string().trim().max(30).optional(),
        portfolioUrl: z.string().url().optional().nullable().or(z.literal("")),
        email: z.string().email().optional(),
        bio: z.string().trim().max(500).optional(),
    }).optional(),
    education: z.array(z.object({
        degree: z.string().trim().min(1).max(100),
        branch: z.string().trim().max(100).optional(),
        institution: z.string().trim().min(1).max(150),
        startDate: z.string().optional(),
        endDate: z.string().optional(),
        graduationYear: z.number().int().min(1950).max(2100).optional(),
        score: z.string().trim().max(20).optional(),
        currentlyStudying: z.boolean().optional(),
    })).optional(),
    skills: z.array(z.object({
        name: z.string().trim().min(1).max(50),
        proficiency: z.enum(["Beginner", "Intermediate", "Advanced"]).default("Beginner"),
        category: z.string().trim().max(50).optional(),
    })).optional(),
    experience: z.array(z.object({
        title: z.string().trim().min(1).max(100),
        organization: z.string().trim().min(1).max(150),
        type: z.enum(["Internship", "Full-time", "Freelance", "Project"]),
        startDate: z.string().min(1),
        endDate: z.string().optional(),
        currentlyWorking: z.boolean().optional(),
        summary: z.string().trim().max(1000).optional(),
    })).optional(),
    certifications: z.array(z.object({
        name: z.string().trim().min(1).max(150),
        issuer: z.string().trim().min(1).max(150),
        issueDate: z.string().min(1),
        credentialUrl: z.string().url().optional().nullable().or(z.literal("")),
        credentialId: z.string().trim().max(100).optional(),
        expiryDate: z.string().optional(),
    })).optional(),
    githubProfile: z.object({
        username: z.string().trim().max(100).optional(),
        url: z.string().url().optional().nullable().or(z.literal("")),
        featuredStack: z.string().trim().max(200).optional(),
        notes: z.string().trim().max(500).optional(),
    }).optional(),
    linkedinProfile: z.object({
        url: z.string().url().optional().nullable().or(z.literal("")),
        headline: z.string().trim().max(200).optional(),
        summary: z.string().trim().max(500).optional(),
    }).optional(),
    targetRoles: z.array(z.string()).optional(),
    experienceLevel: z.enum(["Fresher", "EntryLevel", "MidLevel", "SeniorLevel"]).optional(),
})

const apiResponseSchema = {
    type: Type.OBJECT,
    properties: {
        personalDetails: {
            type: Type.OBJECT,
            properties: {
                fullName: { type: Type.STRING },
                headline: { type: Type.STRING },
                location: { type: Type.STRING },
                phone: { type: Type.STRING },
                portfolioUrl: { type: Type.STRING },
                email: { type: Type.STRING },
                bio: { type: Type.STRING },
            },
        },
        education: {
            type: Type.ARRAY,
            items: {
                type: Type.OBJECT,
                properties: {
                    degree: { type: Type.STRING },
                    branch: { type: Type.STRING },
                    institution: { type: Type.STRING },
                    startDate: { type: Type.STRING },
                    endDate: { type: Type.STRING },
                    graduationYear: { type: Type.INTEGER },
                    score: { type: Type.STRING },
                    currentlyStudying: { type: Type.BOOLEAN },
                },
                required: ["degree", "institution"],
            },
        },
        skills: {
            type: Type.ARRAY,
            items: {
                type: Type.OBJECT,
                properties: {
                    name: { type: Type.STRING },
                    proficiency: { type: Type.STRING, enum: ["Beginner", "Intermediate", "Advanced"] },
                    category: { type: Type.STRING },
                },
                required: ["name"],
            },
        },
        experience: {
            type: Type.ARRAY,
            items: {
                type: Type.OBJECT,
                properties: {
                    title: { type: Type.STRING },
                    organization: { type: Type.STRING },
                    type: { type: Type.STRING, enum: ["Internship", "Full-time", "Freelance", "Project"] },
                    startDate: { type: Type.STRING },
                    endDate: { type: Type.STRING },
                    currentlyWorking: { type: Type.BOOLEAN },
                    summary: { type: Type.STRING },
                },
                required: ["title", "organization", "type", "startDate"],
            },
        },
        certifications: {
            type: Type.ARRAY,
            items: {
                type: Type.OBJECT,
                properties: {
                    name: { type: Type.STRING },
                    issuer: { type: Type.STRING },
                    issueDate: { type: Type.STRING },
                    credentialUrl: { type: Type.STRING },
                    credentialId: { type: Type.STRING },
                    expiryDate: { type: Type.STRING },
                },
                required: ["name", "issuer", "issueDate"],
            },
        },
        githubProfile: {
            type: Type.OBJECT,
            properties: {
                username: { type: Type.STRING },
                url: { type: Type.STRING },
                featuredStack: { type: Type.STRING },
                notes: { type: Type.STRING },
            },
        },
        linkedinProfile: {
            type: Type.OBJECT,
            properties: {
                url: { type: Type.STRING },
                headline: { type: Type.STRING },
                summary: { type: Type.STRING },
            },
        },
        targetRoles: { type: Type.ARRAY, items: { type: Type.STRING } },
        experienceLevel: { type: Type.STRING, enum: ["Fresher", "EntryLevel", "MidLevel", "SeniorLevel"] },
    },
    required: [],
}

// Regex-based fallback extraction
const extractWithRegex = (text) => {
    const result = {
        personalDetails: {},
        education: [],
        skills: [],
        experience: [],
        certifications: [],
        githubProfile: {},
        linkedinProfile: {},
        targetRoles: [],
        experienceLevel: undefined,
    }

    // Email extraction
    const emailMatch = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/)
    if (emailMatch) result.personalDetails.email = emailMatch[0]

    // Phone extraction
    const phoneMatch = text.match(/(\+?\d{1,3}[-.\s]?)?(\(?\d{3}\)?[-.\s]?)?\d{3}[-.\s]?\d{4}/)
    if (phoneMatch) result.personalDetails.phone = phoneMatch[0]

    // LinkedIn URL
    const linkedinMatch = text.match(/linkedin\.com\/in\/[a-zA-Z0-9_-]+/)
    if (linkedinMatch) result.linkedinProfile.url = `https://${linkedinMatch[0]}`

    // GitHub URL
    const githubMatch = text.match(/github\.com\/[a-zA-Z0-9_-]+/)
    if (githubMatch) result.githubProfile.url = `https://${githubMatch[0]}`

    // Portfolio URL
    const portfolioMatch = text.match(/https?:\/\/[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}(?:\/[^\s]*)?/)
    if (portfolioMatch && !portfolioMatch[0].includes("linkedin") && !portfolioMatch[0].includes("github")) {
        result.personalDetails.portfolioUrl = portfolioMatch[0]
    }

    // Name extraction (first few lines, look for capitalized words)
    const lines = text.split("\n").map(l => l.trim()).filter(Boolean)
    if (lines.length > 0) {
        const nameCandidate = lines[0].match(/^[A-Z][a-z]+(?:\s+[A-Z][a-z]+){1,3}$/)
        if (nameCandidate) result.personalDetails.fullName = nameCandidate[0]
    }

    // Skills section - common keywords
    const skillKeywords = [
        "JavaScript", "TypeScript", "Python", "Java", "C++", "C#", "Go", "Rust", "Ruby", "PHP",
        "React", "Vue", "Angular", "Next.js", "Node.js", "Express", "Django", "Flask", "Spring",
        "PostgreSQL", "MongoDB", "MySQL", "Redis", "Docker", "Kubernetes", "AWS", "Azure", "GCP",
        "Git", "CI/CD", "GraphQL", "REST", "HTML", "CSS", "Tailwind", "Sass", "Webpack", "Vite",
        "Testing", "Jest", "Cypress", "Playwright", "Agile", "Scrum", "Kanban", "TDD", "BDD",
    ]
    const foundSkills = new Set()
    const lowerText = text.toLowerCase()
    for (const skill of skillKeywords) {
        if (lowerText.includes(skill.toLowerCase())) {
            foundSkills.add(skill)
        }
    }
    result.skills = Array.from(foundSkills).map(name => ({
        name,
        proficiency: "Intermediate",
        category: "Technical",
    }))

    return result
}

// Extract text from PDF
const extractTextFromPdf = async (buffer) => {
    const parser = new PDFParse({ data: buffer })
    try {
        const result = await parser.getText()
        return result.text || ""
    } finally {
        await parser.destroy()
    }
}

// Extract text from DOCX
const extractTextFromDocx = async (buffer) => {
    const result = await mammoth.extractRawText({ buffer })
    return result.value || ""
}

const extractTextFromFile = async (buffer, mimeType) => {
    if (mimeType === "application/pdf") {
        return extractTextFromPdf(buffer)
    } else if (mimeType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
        return extractTextFromDocx(buffer)
    }
    throw new Error("Unsupported file type")
}

const parseResumeWithLLM = async (text) => {
    const prompt = `Extract structured resume data from the following text. Return JSON with these fields:
- personalDetails: { fullName, headline, location, phone, portfolioUrl, email, bio }
- education: [{ degree, branch, institution, startDate, endDate, graduationYear, score, currentlyStudying }]
- skills: [{ name, proficiency: "Beginner"|"Intermediate"|"Advanced", category }]
- experience: [{ title, organization, type: "Internship"|"Full-time"|"Freelance"|"Project", startDate, endDate, currentlyWorking, summary }]
- certifications: [{ name, issuer, issueDate, credentialUrl, credentialId, expiryDate }]
- githubProfile: { username, url, featuredStack, notes }
- linkedinProfile: { url, headline, summary }
- targetRoles: [string]
- experienceLevel: "Fresher"|"EntryLevel"|"MidLevel"|"SeniorLevel"

Resume text:
${text.slice(0, 15000)}`

    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: apiResponseSchema,
            },
        })

        const rawResponse = response?.text ?? response?.outputText ?? (Array.isArray(response?.output) ? response.output[0]?.content : undefined)
        if (!rawResponse) {
            throw new Error("Gemini API returned an unexpected response format.")
        }

        return JSON.parse(rawResponse)
    } catch (error) {
        console.error("LLM parsing failed, using regex fallback:", error.message)
        return null
    }
}

const validateAndNormalizeParsedData = (data) => {
    // Normalize URLs first
    const normalizedData = normalizeParsedDataUrls(data)
    try {
        // First try Zod validation
        const validated = parsedResumeSchema.parse(normalizedData)
        return { success: true, data: validated }
    } catch (zodError) {
        console.warn("Zod validation failed, attempting partial recovery:", zodError.message)

        // Try to salvage what we can - using normalized data
        const recovered = {}
        const sections = [
            "personalDetails", "education", "skills", "experience",
            "certifications", "githubProfile", "linkedinProfile", "targetRoles", "experienceLevel"
        ]

        for (const section of sections) {
            if (normalizedData[section] !== undefined) {
                try {
                    // Validate each section individually
                    switch (section) {
                        case "personalDetails":
                            recovered.personalDetails = parsedResumeSchema.shape.personalDetails.parse(normalizedData.personalDetails)
                            break
                        case "education":
                            recovered.education = z.array(parsedResumeSchema.shape.education.element).parse(normalizedData.education)
                            break
                        case "skills":
                            recovered.skills = z.array(parsedResumeSchema.shape.skills.element).parse(normalizedData.skills)
                            break
                        case "experience":
                            recovered.experience = z.array(parsedResumeSchema.shape.experience.element).parse(normalizedData.experience)
                            break
                        case "certifications":
                            recovered.certifications = z.array(parsedResumeSchema.shape.certifications.element).parse(normalizedData.certifications)
                            break
                        case "githubProfile":
                            recovered.githubProfile = parsedResumeSchema.shape.githubProfile.parse(normalizedData.githubProfile)
                            break
                        case "linkedinProfile":
                            recovered.linkedinProfile = parsedResumeSchema.shape.linkedinProfile.parse(normalizedData.linkedinProfile)
                            break
                        case "targetRoles":
                            recovered.targetRoles = z.array(z.string()).parse(normalizedData.targetRoles)
                            break
                        case "experienceLevel":
                            recovered.experienceLevel = parsedResumeSchema.shape.experienceLevel.parse(normalizedData.experienceLevel)
                            break
                    }
                } catch (e) {
                    console.warn(`Failed to parse ${section}:`, e.message)
                }
            }
        }

        return { success: true, data: recovered, warnings: ["Partial data recovered from validation failure"] }
    }
}

const parseResume = async (buffer, mimeType) => {
    const rawText = await extractTextFromFile(buffer, mimeType)

    if (!rawText.trim()) {
        throw new Error("Unable to extract text from the file")
    }

    // Try LLM parsing
    const llmResult = await parseResumeWithLLM(rawText)

    let parsedData
    let analysisMetadata = {
        modelVersion: "gemini-2.5-flash",
        confidence: 0,
        sectionsExtracted: [],
        warnings: [],
    }

    if (llmResult) {
        const validation = validateAndNormalizeParsedData(llmResult)
        parsedData = validation.data
        analysisMetadata.confidence = 0.9
        analysisMetadata.sectionsExtracted = Object.keys(parsedData).filter(k => parsedData[k] && (Array.isArray(parsedData[k]) ? parsedData[k].length > 0 : Object.keys(parsedData[k]).length > 0))
        if (validation.warnings) {
            analysisMetadata.warnings.push(...validation.warnings)
        }
    } else {
        // Fallback to regex
        parsedData = extractWithRegex(rawText)
        analysisMetadata.modelVersion = "regex-fallback"
        analysisMetadata.confidence = 0.3
        analysisMetadata.sectionsExtracted = Object.keys(parsedData).filter(k => parsedData[k] && (Array.isArray(parsedData[k]) ? parsedData[k].length > 0 : Object.keys(parsedData[k]).length > 0))
        analysisMetadata.warnings.push("LLM parsing failed, used regex fallback")
    }

    // Ensure all sections exist
    const defaultSections = {
        personalDetails: {},
        education: [],
        skills: [],
        experience: [],
        certifications: [],
        githubProfile: {},
        linkedinProfile: {},
        targetRoles: [],
        experienceLevel: undefined,
    }

    for (const [key, defaultValue] of Object.entries(defaultSections)) {
        if (!parsedData[key]) {
            parsedData[key] = defaultValue
        }
    }

    // Calculate metadata
    const wordCount = rawText.split(/\s+/).filter(Boolean).length
    const pageCount = mimeType === "application/pdf" ? Math.ceil(rawText.length / 3000) : 1

    return {
        parsedData,
        rawText,
        analysisMetadata: {
            ...analysisMetadata,
            extractedAt: new Date(),
            rawResponse: llmResult,
        },
        metadata: {
            wordCount,
            pageCount,
            language: "en", // Could be enhanced with language detection
        },
    }
}

module.exports = {
    parseResume,
    extractTextFromFile,
    extractTextFromPdf,
    extractTextFromDocx,
    validateAndNormalizeParsedData,
    parsedResumeSchema,
}