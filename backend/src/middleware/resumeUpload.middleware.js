const multer = require("multer")
const crypto = require("crypto")

const ALLOWED_MIME_TYPES = {
    "application/pdf": [0x25, 0x50, 0x44, 0x46], // %PDF
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [
        0x50, 0x4B, 0x03, 0x04, // PK..
        0x50, 0x4B, 0x05, 0x06, // PK.. (empty archive)
        0x50, 0x4B, 0x07, 0x08, // PK.. (spanned archive)
    ],
}

const MAX_FILE_SIZE = 10 * 1024 * 1024 // 10MB

const validateFileSignature = (buffer, mimeType) => {
    const signatures = ALLOWED_MIME_TYPES[mimeType]
    if (!signatures) return false

    // Check multiple possible signatures for DOCX (which is a ZIP archive)
    if (mimeType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
        // Check first 4 bytes for ZIP signatures
        const header = Array.from(buffer.slice(0, 4))
        return signatures.some((sig) =>
            sig.every((byte, idx) => header[idx] === byte)
        )
    }

    // PDF check
    const header = Array.from(buffer.slice(0, signatures.length))
    return signatures.every((byte, idx) => header[idx] === byte)
}

const fileFilter = (req, file, cb) => {
    if (!ALLOWED_MIME_TYPES[file.mimetype]) {
        return cb(new Error("Invalid file type. Only PDF and DOCX files are allowed."), false)
    }
    cb(null, true)
}

const storage = multer.memoryStorage()

const uploadResume = multer({
    storage,
    limits: {
        fileSize: MAX_FILE_SIZE,
        files: 1,
    },
    fileFilter,
})

// Additional validation middleware to check magic bytes after multer
const validateResumeFile = async (req, res, next) => {
    try {
        if (!req.file) {
            return res.status(400).json({ success: false, message: "No file uploaded." })
        }

        const { buffer, mimetype, originalname, size } = req.file

        // Validate magic bytes
        if (!validateFileSignature(buffer, mimetype)) {
            return res.status(400).json({
                success: false,
                message: "File content does not match its type. Please upload a valid PDF or DOCX file.",
            })
        }

        // Generate file hash for deduplication
        const fileHash = crypto.createHash("sha256").update(buffer).digest("hex")
        req.fileHash = fileHash

        next()
    } catch (error) {
        console.error("File validation error:", error)
        return res.status(500).json({ success: false, message: "File validation failed." })
    }
}

module.exports = {
    uploadResume,
    validateResumeFile,
    ALLOWED_MIME_TYPES,
    MAX_FILE_SIZE,
}