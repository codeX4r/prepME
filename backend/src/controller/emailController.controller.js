const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const userModel = require("../model/user.model.js");
const { sendEmail } = require("../services/email.service.js")
const { forgotPasswordMailTemplate } = require("../templates/forgotPassword.template.js")



async function verifyEmailToken(req, res) {
    const token = req.params.token;

    const hashedToken = crypto
        .createHash("sha256")
        .update(token)
        .digest("hex");

    try {
        const user = await userModel.findOne({
            emailVerificationToken: hashedToken,
            emailVerificationExpiry: { $gt: new Date() }
        });

        if (!user) {
            return res.status(400).json({
                success: false,
                message: "Verification link has expired or is invalid. Please request a new one."
            });
        }

        user.isEmailVerified = true;
        user.emailVerificationToken = null;
        user.emailVerificationExpiry = null;

        await user.save();

        return res.status(200).json({
            success: true,
            message: "Email verified successfully. You can now log in."
        });

    } catch (error) {
        console.error("Email verification error:", error);
        return res.status(500).json({
            success: false,
            message: "An error occurred during email verification. Please try again later."
        });
    }
}

async function forgotPassword(req, res) {

    const { email } = req.body

    try {
        // Always return success to prevent email enumeration
        const genericMessage = "If the email exists and is verified, a password reset link has been sent."

        const user = await userModel.findOne({ "email": email })

        if (!user) {
            return res.status(200).json({ success: true, message: genericMessage })
        }

        // Only send reset email if user is verified
        if (!user.isEmailVerified && !user.isVerified) {
            return res.status(200).json({ success: true, message: genericMessage })
        }

        // Invalidate any existing reset tokens
        user.resetToken = undefined;
        user.resetTokenExpires = undefined

        const resetToken = crypto.randomBytes(32).toString("hex")
        const hashedResetToken = crypto.createHash("sha256").update(resetToken).digest("hex")
        const resetTokenExpiry = Date.now() + 15 * 60 * 1000 // 15 minutes
        user.resetToken = hashedResetToken
        user.resetTokenExpires = resetTokenExpiry
        await user.save()

        const resetTokenUrl = `${process.env.CLIENT_URL}/forgot-password/${resetToken}`

        try {
            await sendEmail({ template: forgotPasswordMailTemplate, to: email, subject: "Reset your password", url: resetTokenUrl })
        } catch (emailError) {
            // Clear token on email failure (don't leave dangling token)
            user.resetToken = undefined
            user.resetTokenExpires = undefined
            await user.save()
            console.error("Failed to send reset email:", emailError)
            // Return generic message to not reveal email-related issues
            return res.status(200).json({ success: true, message: genericMessage })
        }

        return res.status(200).json({ success: true, message: genericMessage })

    } catch (err) {
        console.error("Forgot password error:", err);
        return res.status(500).json({ success: false, message: "An error occurred. Please try again later." })
    }
}

async function resetPasswordToken(req, res) {

    const { password, token } = req.body

    if (!password || password.length < 8) {
        return res.status(400).json({
            success: false,
            message: "Password must be at least 8 characters"
        });
    }

    try {
        const hashedToken = crypto.createHash("sha256").update(token).digest("hex")

        const user = await userModel.findOne({ resetToken: hashedToken })
        if (!user) {
            return res.status(400).json({ success: false, message: "Invalid or expired reset token." })
        }

        if (user.resetTokenExpires < Date.now()) {
            return res.status(400).json({ success: false, message: "Reset token has expired. Please request a new one." })
        }

        const newPassword = await bcrypt.hash(password, 10)

        // Clear all auth tokens on password reset
        user.password = newPassword
        user.resetToken = undefined
        user.resetTokenExpires = undefined
        user.refreshToken = undefined
        await user.save()

        return res.status(200).json({ success: true, message: "Password reset successfully. Please log in with your new password." })
    } catch (err) {
        console.error("Reset password error:", err)
        return res.status(500).json({ success: false, message: "Failed to reset password. Please try again." })
    }
}

module.exports = { verifyEmailToken, forgotPassword, resetPasswordToken };