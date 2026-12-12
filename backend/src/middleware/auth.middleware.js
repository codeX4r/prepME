const jwt = require("jsonwebtoken")
const tokenBlackListModel = require("../model/blacklist.model.js")

async function authUser(req, res, next) {
    const accessToken = req.cookies && req.cookies.accessToken

    if (!accessToken) {
        return res.status(401).json({
            success: false,
            message: "Authentication token not provided."
        })
    }

    try {
        const isTokenBlackListed = await tokenBlackListModel.findOne({ token: accessToken })
        if (isTokenBlackListed) {
            return res.status(401).json({ success: false, message: "Authentication token is invalid or has been revoked." })
        }

        const decoded = jwt.verify(accessToken, process.env.JWT_ACCESS_SECRET)
        req.user = decoded
        next()
    } catch (err) {
        console.error("authUser error:", err)
        return res.status(401).json({ success: false, message: "Invalid or expired authentication token." })
    }
}

module.exports = authUser
