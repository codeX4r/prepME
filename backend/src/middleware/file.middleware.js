const multer = require("multer")

const MAX_FILE_SIZE = 10 * 1024 * 1024 // 10MB

const ALLOWED_MIME_TYPES = [
    "application/pdf",
]

const fileFilter = (req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
        return cb(new Error("Invalid file type. Only PDF files are allowed."), false)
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

module.exports = uploadResume