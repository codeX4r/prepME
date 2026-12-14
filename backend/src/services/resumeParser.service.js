/**
 * Deterministic Resume Parsing Engine (API-free)
 *
 * Pure Node.js parser: layout-aware text extraction, section segmentation,
 * entity extraction, and skills taxonomy matching. Zero external API calls.
 *
 * Pipeline:
 *   extractText (pdf-parse / mammoth) -> splitLines -> segmentSections
 *   -> parseHeader (name/email/phone/links) -> parseSections (skills/experience/
 *   projects/education/certifications) -> confidence + warnings
 */

const { PDFParse } = require("pdf-parse")
const mammoth = require("mammoth")

// ============================================================
// 1. Text Extraction
// ============================================================

const extractTextFromPdf = async (buffer) => {
    const parser = new PDFParse({ data: buffer })
    try {
        const result = await parser.getText()
        return result.text || ""
    } finally {
        await parser.destroy()
    }
}

const extractTextFromDocx = async (buffer) => {
    const result = await mammoth.extractRawText({ buffer })
    return result.value || ""
}

const extractText = async (buffer, mimeType) => {
    if (mimeType === "application/pdf") return extractTextFromPdf(buffer)
    if (mimeType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
        return extractTextFromDocx(buffer)
    }
    throw new Error("Unsupported file type")
}

// ============================================================
// 2. Line Normalization
// ============================================================

const splitLines = (text) =>
    text
        .replace(/\r\n/g, "\n")
        .replace(/[•●▪◦⁃∙·]/g, "•") // normalize bullets
        .split("\n")
        .map((l) => l.replace(/\s+/g, " ").trim())
        .filter((l, i, arr) => l.length > 0 || (i > 0 && arr[i - 1].length > 0))

// ============================================================
// 3. Section Segmentation
// ============================================================

const SECTION_SYNONYMS = {
    experience: ["experience", "work experience", "professional experience", "employment", "employment history", "work history", "career history", "relevant experience", "internships", "internship experience", "experience & internships", "experience and internships", "work experience & internships", "work experience and internships"],
    projects: ["projects", "personal projects", "academic projects", "key projects", "selected projects", "technical projects", "project work"],
    education: ["education", "academic background", "academics", "educational qualification", "qualifications"],
    skills: ["skills", "technical skills", "core skills", "key skills", "skills & tools", "technologies", "tech stack", "technical proficiencies"],
    certifications: ["certifications", "certificates", "licenses & certifications", "certifications & training"],
}

const classifyHeading = (line) => {
    const clean = line.toLowerCase().replace(/[:\-–—•]+$/g, "").trim()
    if (clean.length === 0 || clean.length > 60) return null
    // A heading is short, often ALL CAPS or Title Case, no ending period
    if (/[.]$/.test(line)) return null
    for (const [section, synonyms] of Object.entries(SECTION_SYNONYMS)) {
        if (synonyms.includes(clean)) return section
    }
    return null
}

const segmentSections = (lines) => {
    const sections = { header: [], experience: [], projects: [], education: [], skills: [], certifications: [] }
    let current = "header"
    for (const line of lines) {
        const heading = classifyHeading(line)
        if (heading) {
            current = heading
            continue
        }
        // stop header at first blank line after contact info or at 15 lines
        if (current === "header" && sections.header.length > 0 && line === "") {
            continue
        }
        if (current === "header" && sections.header.length >= 15) {
            current = "unknown"
            continue
        }
        if (current !== "unknown" || line !== "") {
            if (sections[current]) sections[current].push(line)
        }
    }
    return sections
}

// ============================================================
// 4. Header Parsing (name, email, phone, links)
// ============================================================

const EMAIL_RE = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/
const PHONE_RE = /(\+?\d{1,3}[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}/
const LINKEDIN_RE = /(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[a-zA-Z0-9_%-]+/i
const GITHUB_RE = /(?:https?:\/\/)?(?:www\.)?github\.com\/[a-zA-Z0-9_-]+/i
const PORTFOLIO_RE = /(?:https?:\/\/)(?!.*(linkedin|github)\.)[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}(?:\/[^\s,;)]*)?/i

const NAME_STOPWORDS = new Set([
    "resume", "curriculum", "vitae", "cv", "profile", "portfolio", "contact",
    "email", "phone", "address", "linkedin", "github", "summary", "objective",
])

const looksLikeName = (line) => {
    if (line.length < 3 || line.length > 50) return false
    if (/\d|@|https?:|•/.test(line)) return false
    const words = line.split(/\s+/)
    if (words.length < 1 || words.length > 5) return false
    if (words.some((w) => NAME_STOPWORDS.has(w.toLowerCase()))) return false
    // Each word starts with a letter (allow initials like "J.")
    return words.every((w) => /^[A-Za-z][A-Za-z.'-]*$/.test(w))
}

const guessLocation = (headerLines) => {
    // Common pattern: "City, ST" or "City, Country" as standalone-ish line
    for (const line of headerLines) {
        const m = line.match(/^([A-Z][a-zA-Z.\s]+,\s*[A-Z][a-zA-Z.\s]{1,30})$/)
        if (m && !/\d/.test(m[1])) return m[1].trim()
    }
    return ""
}

const parseHeader = (headerLines) => {
    const joined = headerLines.join("\n")
    const details = { fullName: "", email: "", phone: "", location: "", portfolioUrl: "" }

    for (const line of headerLines) {
        if (!details.fullName && looksLikeName(line)) {
            details.fullName = line
            continue
        }
        if (!details.email) {
            const m = line.match(EMAIL_RE)
            if (m) details.email = m[0]
        }
        if (!details.phone) {
            const m = line.match(PHONE_RE)
            if (m) details.phone = m[0]
        }
    }

    const linkedinMatch = joined.match(LINKEDIN_RE)
    const githubMatch = joined.match(GITHUB_RE)
    const portfolioMatch = joined.match(PORTFOLIO_RE)

    details.location = guessLocation(headerLines)

    return {
        personalDetails: details,
        linkedinProfile: linkedinMatch ? { url: linkedinMatch[0].startsWith("http") ? linkedinMatch[0] : `https://${linkedinMatch[0]}` } : {},
        githubProfile: githubMatch ? { url: githubMatch[0].startsWith("http") ? githubMatch[0] : `https://${githubMatch[0]}` } : {},
        portfolioUrl: portfolioMatch ? portfolioMatch[0] : "",
    }
}

// ============================================================
// 5. Skills Taxonomy & Parsing
// ============================================================

const SKILLS_TAXONOMY = {
    Languages: ["JavaScript", "TypeScript", "Python", "Java", "C++", "C", "C#", "Go", "Rust", "Ruby", "PHP", "Kotlin", "Swift", "R", "MATLAB", "SQL", "Bash", "Scala", "Dart"],
    Frontend: ["React", "React Native", "Next.js", "Vue", "Angular", "Svelte", "HTML", "CSS", "Sass", "Tailwind CSS", "Tailwind", "Bootstrap", "Redux", "jQuery", "Vite", "Webpack", "Material UI"],
    Backend: ["Node.js", "Express", "Django", "Flask", "FastAPI", "Spring Boot", "Spring", "Rails", "Laravel", "GraphQL", "REST API", "REST APIs", "Microservices", "NestJS"],
    Databases: ["MongoDB", "PostgreSQL", "MySQL", "SQLite", "Redis", "Firebase", "DynamoDB", "Oracle", "SQL Server", "Elasticsearch", "Supabase"],
    "Data & Analytics": ["Pandas", "NumPy", "SciPy", "scikit-learn", "TensorFlow", "PyTorch", "Keras", "OpenCV", "Power BI", "PowerBI", "Tableau", "Excel", "Matplotlib", "Seaborn", "Jupyter", "Spark", "Hadoop", "Airflow", "dbt", "Looker", "SPSS"],
    "Cloud & DevOps": ["AWS", "Azure", "GCP", "Google Cloud", "Docker", "Kubernetes", "Jenkins", "CI/CD", "Terraform", "Ansible", "Heroku", "Vercel", "Netlify", "Nginx", "Linux", "Git", "GitHub Actions"],
    "Testing & Tools": ["Jest", "Vitest", "Cypress", "Playwright", "Mocha", "Selenium", "JUnit", "Pytest", "Postman", "Jira", "Figma", "Agile", "Scrum", "TDD", "SOLID", "GitLab"],
    "Concepts": ["OOP", "Data Structures", "Algorithms", "DSA", "Machine Learning", "Deep Learning", "NLP", "Computer Vision", "Data Analysis", "Data Visualization", "Statistics", "A/B Testing", "System Design", "ETL", "Data Warehousing", "Big Data"],
}

// lowercase lookup map: skill name -> category
const SKILL_LOOKUP = (() => {
    const map = new Map()
    for (const [category, skills] of Object.entries(SKILLS_TAXONOMY)) {
        for (const skill of skills) map.set(skill.toLowerCase(), { name: skill, category })
    }
    return map
})()

const parseSkills = (skillLines) => {
    const found = new Map() // lower -> { name, proficiency, category }

    const addSkill = (raw) => {
        const name = raw.trim().replace(/^[-•*\s]+/, "").replace(/[.,;]+$/, "").trim()
        if (!name || name.length > 40 || name.length < 1) return
        const key = name.toLowerCase()
        if (found.has(key)) return
        const tax = SKILL_LOOKUP.get(key)
        found.set(key, {
            name: tax ? tax.name : name,
            proficiency: "Intermediate",
            category: tax ? tax.category : "Other",
        })
    }

    for (const line of skillLines) {
        // Strip leading bullet/label like "Languages:" or "Technical Skills:"
        const content = line.replace(/^[^:]{0,30}:\s*/, "")
        // Tokenize on commas, pipes, bullets, and " | "
        content.split(/[,|•]|\s{2,}/).forEach(addSkill)
    }

    // Also scan whole text for taxonomy matches not explicitly listed
    return Array.from(found.values())
}

const detectTrackSkills = (allText) => {
    const lower = allText.toLowerCase()
    const tracks = { SDE: 0, Frontend: 0, "Data Analyst": 0 }
    const sdeSignals = ["node.js", "express", "mongodb", "postgresql", "api", "system design", "docker", "microservices", "java", "python", "dsa", "algorithms"]
    const frontendSignals = ["react", "vue", "angular", "html", "css", "tailwind", "javascript", "typescript", "next.js", "redux", "responsive"]
    const daSignals = ["pandas", "numpy", "sql", "power bi", "powerbi", "tableau", "excel", "statistics", "data analysis", "visualization", "matplotlib", "dashboard"]
    for (const s of sdeSignals) if (lower.includes(s)) tracks.SDE++
    for (const s of frontendSignals) if (lower.includes(s)) tracks.Frontend++
    for (const s of daSignals) if (lower.includes(s)) tracks["Data Analyst"]++
    return tracks
}

// ============================================================
// 6. Date Range Parsing
// ============================================================

const MONTHS = "jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|sept"
const DATE_RANGE_RE = new RegExp(
    `((?:${MONTHS})[a-z]*\\.?\\s*\\d{4}|\\d{1,2}/\\d{4}|\\d{4})\\s*(?:-|–|—|to|until)\\s*((?:${MONTHS})[a-z]*\\.?\\s*\\d{4}|\\d{1,2}/\\d{4}|\\d{4}|present|current|now|till date|ongoing)`,
    "i"
)
const SINGLE_DATE_RE = new RegExp(`(?:${MONTHS})[a-z]*\\.?\\s*\\d{4}|\\d{4}`, "i")

const normalizeDate = (raw) => {
    if (!raw) return ""
    const clean = raw.trim().replace(/\./g, "")
    const months = { jan: "01", feb: "02", mar: "03", apr: "04", may: "05", jun: "06", jul: "07", aug: "08", sep: "09", oct: "10", nov: "11", dec: "12" }
    const m = clean.toLowerCase().match(/^([a-z]+)\s*(\d{4})$/)
    if (m && months[m[1].slice(0, 3)]) return `${m[2]}-${months[m[1].slice(0, 3)]}-01`
    const numericMonth = clean.match(/^(\d{1,2})\/(\d{4})$/)
    if (numericMonth && Number(numericMonth[1]) >= 1 && Number(numericMonth[1]) <= 12) {
        return `${numericMonth[2]}-${numericMonth[1].padStart(2, "0")}-01`
    }
    if (/^\d{4}$/.test(clean)) return `${clean}-01-01`
    return ""
}

const parseDateRange = (line) => {
    const m = line.match(DATE_RANGE_RE)
    if (!m) return null
    const endIsCurrent = /present|current|now|till date|ongoing/i.test(m[2])
    return {
        startDate: normalizeDate(m[1]),
        endDate: endIsCurrent ? "" : normalizeDate(m[2]),
        isCurrent: endIsCurrent,
    }
}

// ============================================================
// 7. Experience Parsing
// ============================================================

const splitEntryTitle = (value) => {
    const title = value.trim().replace(/^[|,–—-]+|[|,–—-]+$/g, "").trim()
    const separator = title.match(/^(.+?)\s+(?:at|@)\s+(.+)$/i)
        || title.match(/^(.+?)\s+\|\s+(.+)$/)
        || title.match(/^([^,]+),\s+(.+)$/)
    return {
        title: (separator ? separator[1] : title).trim(),
        organization: separator ? separator[2].trim() : "",
    }
}

const inferExperienceType = (value) => {
    if (/intern/i.test(value)) return "Internship"
    if (/freelance|contract/i.test(value)) return "Freelance"
    return "Full-time"
}

const DESCRIPTION_START_RE = /^(?:built|developed|created|designed|implemented|engineered|integrated|delivered|deployed|automated|led|worked|used|leveraged|improved|reduced|increased|analyzed|managed|supported|collaborated|maintained|optimized|responsible|this project|the project|the app\b|the application\b|this\b|that\b|it\b|my\b|our\b|a\b|an\b|the\b)/i

const parseExperience = (lines) => {
    const entries = []
    let current = null

    const flush = () => {
        if (current && (current.title || current.organization)) entries.push(current)
        current = null
    }

    for (const line of lines) {
        if (!line) continue
        const dates = parseDateRange(line)
        if (dates) {
            const dateIndex = line.search(DATE_RANGE_RE)
            const titleParts = splitEntryTitle(dateIndex > 0 ? line.slice(0, dateIndex) : "")
            if (current && !current.startDate) {
                if (!current.title && titleParts.title) current.title = titleParts.title
                if (!current.organization && titleParts.organization) current.organization = titleParts.organization
                current.startDate = dates.startDate
                current.endDate = dates.endDate
                current.currentlyWorking = dates.isCurrent
                if (/intern|freelance|contract|project/i.test(line)) current.type = inferExperienceType(`${current.title} ${line}`)
                continue
            }
            flush()
            const { title, organization } = titleParts
            current = {
                title: title || "",
                organization: organization || "",
                type: inferExperienceType(`${title} ${line}`),
                startDate: dates.startDate,
                endDate: dates.endDate,
                currentlyWorking: dates.isCurrent,
                summary: "",
            }
            continue
        }
        const isBullet = /^[•\-*]/.test(line)
        const cleanLine = line.replace(/^[•\-*]\s*/, "").trim()
        if (current && !isBullet && !current.organization && !current.startDate && cleanLine.length > 2 && cleanLine.length < 100) {
            current.organization = cleanLine
        } else if (current && current.startDate && !isBullet && cleanLine.length > 3 && cleanLine.length < 120 && !DESCRIPTION_START_RE.test(cleanLine)) {
            flush()
            const { title, organization } = splitEntryTitle(cleanLine)
            current = {
                title,
                organization,
                type: inferExperienceType(cleanLine),
                startDate: "",
                endDate: "",
                currentlyWorking: false,
                summary: "",
            }
        } else if (current) {
            const bullet = cleanLine
            current.summary = current.summary ? `${current.summary}\n${bullet}` : bullet
        } else if (!isBullet && cleanLine.length > 3 && cleanLine.length < 120) {
            const { title, organization } = splitEntryTitle(cleanLine)
            current = {
                title,
                organization,
                type: inferExperienceType(cleanLine),
                startDate: "",
                endDate: "",
                currentlyWorking: false,
                summary: "",
            }
        }
    }
    flush()
    return entries.filter((e) => e.title || e.organization)
}

// ============================================================
// 8. Projects Parsing
// ============================================================

const parseProjects = (lines) => {
    const projects = []
    let current = null

    const flush = () => {
        if (current && current.title) projects.push(current)
        current = null
    }

    const cleanUrl = (value) => {
        const raw = value.replace(/[.,;:)\]]+$/, "")
        const candidate = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`
        try {
            const parsed = new URL(candidate)
            return ["http:", "https:"].includes(parsed.protocol) ? parsed.toString() : ""
        } catch {
            return ""
        }
    }

    const cleanProjectHeader = (line) => {
        const dateIndex = line.search(DATE_RANGE_RE)
        const withoutDates = dateIndex >= 0
            ? `${line.slice(0, dateIndex)} ${line.slice(dateIndex).replace(DATE_RANGE_RE, "")}`
            : line
        const withoutUrls = withoutDates.replace(/(?:https?:\/\/|www\.|(?:github|gitlab)\.com\/)[^\s,)]+/gi, "")
        const parts = withoutUrls.split(/\s+\|\s+/).map(part => part.trim()).filter(Boolean)
        const title = (parts.shift() || "").replace(/\s*[-–—]\s*$/, "").trim()
        const techStack = parts
            .flatMap(part => part.replace(/^(?:tech(?:nologies)?|stack|tools)\s*:\s*/i, "").split(/[,;|]/))
            .map(item => item.trim())
            .filter(Boolean)
        return { title, techStack }
    }
    for (const line of lines) {
        if (!line) continue
        const urls = line.match(/(?:https?:\/\/|www\.|(?:github|gitlab)\.com\/)[^\s,)]+/gi) || []
        const normalizedUrls = urls.map(cleanUrl).filter(Boolean)
        const liveUrl = normalizedUrls.find((url) => !/(?:github|gitlab)\.com/i.test(url)) || ""
        const repoUrl = normalizedUrls.find((url) => /(?:github|gitlab)\.com/i.test(url)) || ""

        const isBullet = /^[•\-*]/.test(line)
        const techMatch = line.match(/^(?:tech(?:nologies)?(?:\s*used)?|stack|tools)\s*:\s*(.+)$/i)
        const dates = parseDateRange(line)

        if (techMatch && current) {
            current.techStack = techMatch[1].split(/[,|•]/).map((t) => t.trim()).filter(Boolean)
            continue
        }
        const unlabeledStack = line.split(/[,|]/).map(item => item.trim()).filter(Boolean)
        if (current && !isBullet && unlabeledStack.length >= 2 && unlabeledStack.every(item => SKILL_LOOKUP.has(item.toLowerCase()))) {
            current.techStack = [...new Set([...current.techStack, ...unlabeledStack])]
            continue
        }

        const isLinkOnly = /^(?:live|demo|deployed|repo|repository|github|gitlab|link|url|code)\s*:/i.test(line)
        if (isLinkOnly) {
            if (current) {
                if (repoUrl && !current.repoUrl) current.repoUrl = repoUrl
                if (liveUrl && !current.liveUrl) current.liveUrl = liveUrl
            }
            continue
        }

        const header = cleanProjectHeader(line)
        const hasSentenceVerb = /\b(?:is|are|was|were|has|have|had|tracks|provides|offers|allows|enables|supports|helps|uses|lets|serves|connects|features|manages|automatically|can|will)\b/i.test(header.title)
        const hasInlineTechStack = /\s+\|\s+/.test(line)
        const isHeader = !isBullet && header.title.length > 1 && header.title.length < 100
            && (!current || dates || hasInlineTechStack
                || (!/[.!?]$/.test(header.title) && !DESCRIPTION_START_RE.test(header.title)
                    && !hasSentenceVerb && header.title.split(/\s+/).length <= 8))

        if (isHeader) {
            if (current && !dates && /[.!?]$/.test(header.title)) {
                current.description = current.description ? `${current.description} ${line}` : line
                continue
            }
            flush()
            const dateIndex = line.search(DATE_RANGE_RE)
            const inlineDates = dates || null
            const dateLineStart = dateIndex >= 0 ? line.slice(0, dateIndex) : line
            const inlineUrls = normalizedUrls
            const titleParts = splitEntryTitle(header.title)
            current = {
                title: titleParts.title,
                organization: titleParts.organization,
                description: "",
                techStack: header.techStack,
                liveUrl: liveUrl || "",
                repoUrl: repoUrl || "",
                startDate: inlineDates?.startDate || "",
                endDate: inlineDates?.endDate || "",
                currentlyWorking: inlineDates?.isCurrent || false,
                highlights: [],
            }
            const contextMatch = dateLineStart.match(/\s+(?:at|@)\s+(.+?)(?:\s+\|.*)?$/i)
            if (contextMatch && !current.organization) current.organization = contextMatch[1].trim()
            if (inlineUrls.length > 0 && !current.liveUrl && !current.repoUrl) {
                if (/(?:github|gitlab)\.com/i.test(inlineUrls[0])) current.repoUrl = inlineUrls[0]
                else current.liveUrl = inlineUrls[0]
            }
            continue
        }

        if (current) {
            if (liveUrl && !current.liveUrl) current.liveUrl = liveUrl
            if (repoUrl && !current.repoUrl) current.repoUrl = repoUrl
            if (dates && !current.startDate) {
                current.startDate = dates.startDate
                current.endDate = dates.endDate
                current.currentlyWorking = dates.isCurrent
            } else if (isBullet) {
                current.highlights.push(line.replace(/^[•\-*]\s*/, "").trim())
            } else {
                current.description = current.description ? `${current.description} ${line}` : line
            }
        }
    }
    flush()
    return projects
}

// ============================================================
// 9. Education Parsing
// ============================================================

const DEGREE_RE = /(b\.?tech|b\.?e\b|bachelor(?:'s)?|m\.?tech|m\.?e\b|master(?:'s)?|b\.?sc|m\.?sc|bca|mca|mba|ph\.?d|diploma|class (?:x|xii|10|12)|high school|secondary school)/i

const parseEducation = (lines) => {
    const entries = []
    let current = null

    const flush = () => {
        if (current && (current.institution || current.degree)) entries.push(current)
        current = null
    }

    for (const line of lines) {
        if (!line) continue
        const dates = parseDateRange(line)
        const hasDegree = DEGREE_RE.test(line)
        const hasScore = /\b(cgpa|gpa|percentage|aggregate|score)\s*[:\-]?\s*([\d.]+\s*%?)/i.test(line)

        if (hasDegree || (dates && !current)) {
            flush()
            let degree = ""
            let fieldOfStudy = ""
            const dm = line.match(DEGREE_RE)
            if (dm) {
                degree = dm[0].replace(/\./g, "").toUpperCase()
                // field after "in X"
                const fm = line.match(/\b(?:in|of)\s+([A-Za-z\s&]+?)(?:\s+from|\s*,|\s+–|\s+-|\s*\(|\s*\d|$)/i)
                if (fm) fieldOfStudy = fm[1].trim()
            }
            current = {
                institution: "",
                degree: degree || line.slice(0, 80),
                fieldOfStudy,
                startDate: dates?.startDate || "",
                endDate: dates?.endDate || "",
                currentlyStudying: dates?.isCurrent || false,
                score: "",
            }
            const scoreMatch = line.match(/\b(cgpa|gpa|percentage|aggregate|score)\s*[:\-]?\s*([\d.]+\s*%?)/i)
            if (scoreMatch) current.score = scoreMatch[2]
            // Institution may follow "from X" or "at X" or after a comma
            const im = line.match(/\b(?:from|at)\s+([A-Za-z0-9.,&'\-\s]+?)(?:\s*,|\s*\(|\s*\d{4}|$)/i)
            if (im) current.institution = im[1].trim()
            continue
        }

        if (current) {
            const scoreMatch = line.match(/\b(cgpa|gpa|percentage|aggregate|score)\s*[:\-]?\s*([\d.]+\s*%?)/i)
            if (scoreMatch && !current.score) current.score = scoreMatch[2]
            if (!current.institution && !/^(•|-)/.test(line) && line.length < 100 && !hasScore) {
                current.institution = line.trim()
            }
        }
    }
    flush()
    return entries
}

// ============================================================
// 10. Certifications Parsing
// ============================================================

const CERT_ISSUERS = /(coursera|udemy|udacity|edureka|google|aws|microsoft|ibm|oracle|nptel|linkedin learning|meta|freecodecamp|hackerrank|kaggle)/i

const parseCertifications = (lines) => {
    const certs = []
    const FULL_DATE_RE = new RegExp(`((?:${MONTHS})[a-z]*\\.?\\s*\\d{4})`, "i")
    for (const line of lines) {
        if (!line) continue
        const urls = line.match(/https?:\/\/[^\s,)]+/g) || []
        const dateMatch = line.match(FULL_DATE_RE)
        const name = line
            .replace(/^•\s*/, "")
            .replace(DATE_RANGE_RE, "")
            .replace(FULL_DATE_RE, "")
            .replace(/https?:\/\/[^\s,)]+/g, "")
            .replace(/[-–|,]\s*$/, "")
            .trim()
        if (name.length < 3) continue
        certs.push({
            name: name.slice(0, 150),
            issuer: (line.match(CERT_ISSUERS)?.[0] || "").replace(" linkedin learning", "LinkedIn Learning"),
            issueDate: dateMatch ? normalizeDate(dateMatch[0]) : "",
            credentialId: "",
            credentialUrl: urls[0] || "",
        })
    }
    return certs
}

// ============================================================
// 11. Confidence & Warnings
// ============================================================

const computeQuality = (result) => {
    const warnings = []
    const sectionsExtracted = []

    if (!result.personalDetails.fullName) warnings.push("Full name not detected in header.")
    if (!result.personalDetails.email) warnings.push("Email address not found.")
    if (!result.personalDetails.phone) warnings.push("Phone number not found.")
    if (result.skills.length === 0) warnings.push("No skills section detected.")
    if (result.experience.length === 0) warnings.push("No work experience entries detected.")
    if (result.projects.length === 0) warnings.push("No project entries detected.")
    if (result.education.length === 0) warnings.push("No education entries detected.")

    const checks = [
        result.personalDetails.fullName,
        result.personalDetails.email,
        result.personalDetails.phone,
        result.skills.length > 0,
        result.experience.length > 0,
        result.education.length > 0,
        result.projects.length > 0,
        result.certifications.length > 0,
    ]
    const score = checks.filter(Boolean).length / checks.length
    for (const key of ["personalDetails", "experience", "projects", "education", "skills", "certifications"]) {
        const v = result[key]
        const hasContent = Array.isArray(v) ? v.length > 0 : Object.values(v || {}).some((x) => x)
        if (hasContent) sectionsExtracted.push(key)
    }

    return { parseStatus: score >= 0.6 ? "parsed" : "partial", parseWarnings: warnings, confidence: score, sectionsExtracted }
}

// ============================================================
// 12. Main Parse Function
// ============================================================

const parseResumeDeterministic = async (buffer, mimeType) => {
    const rawText = await extractText(buffer, mimeType)
    if (!rawText || !rawText.trim()) {
        throw new Error("EMPTY_DOCUMENT")
    }

    const lines = splitLines(rawText)
    const sections = segmentSections(lines)

    const header = parseHeader(sections.header)

    const result = {
        personalDetails: {
            fullName: header.personalDetails.fullName || "",
            headline: "",
            location: header.personalDetails.location || "",
            phone: header.personalDetails.phone || "",
            portfolioUrl: header.portfolioUrl || "",
            email: header.personalDetails.email || "",
            bio: "",
        },
        education: parseEducation(sections.education),
        skills: parseSkills(sections.skills),
        experience: parseExperience(sections.experience),
        certifications: parseCertifications(sections.certifications),
        projects: parseProjects(sections.projects),
        githubProfile: header.githubProfile || {},
        linkedinProfile: header.linkedinProfile || {},
        targetRoles: [],
        experienceLevel: "",
    }

    const quality = computeQuality(result)
    const trackAffinity = detectTrackSkills(rawText)
    const wordCount = rawText.split(/\s+/).filter(Boolean).length

    return {
        parsedData: result,
        rawText,
        parseMeta: {
            ...quality,
            trackAffinity,
            metadata: { wordCount, pageCount: Math.ceil(rawText.length / 3000) || 1 },
        },
    }
}

module.exports = {
    parseResumeDeterministic,
    extractText,
    extractTextFromPdf,
    extractTextFromDocx,
    splitLines,
    segmentSections,
    parseHeader,
    parseSkills,
    parseExperience,
    parseProjects,
    parseEducation,
    parseCertifications,
    parseDateRange,
    detectTrackSkills,
    SKILLS_TAXONOMY,
}