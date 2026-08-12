const crypto = require("crypto");
const userModel = require("../model/user.model.js");
const { sendEmail } = require("../services/email.service.js")
const { forgotPasswordMailTemplate } = require("../templates/forgotPassword.template.js")
const bycrypt = require("bcryptjs")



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
                message: "Time limit exceeded, please retry."
            });
        }

        console.log(user)

        user.isEmailVerified = true;
        user.emailVerificationToken = null;
        user.emailVerificationExpiry = null;

        await user.save();

        return res.status(200).json({
            success: true,
            message: "Email verified successfully."
        });

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            success: false,
            message: "Error in email verification."
        });
    }
}

async function forgotPassword(req, res) {

    const { email } = req.body
    // console.log(email);
    try {

        const user = await userModel.findOne({ "email": email })

        if (!user || (!user.isEmailVerified && !user.isVerified)) return res.status(200).json({ success: false, message: "Email sent successfully if exists" })

        const resetToken = crypto.randomBytes(32).toString("hex")
        const hashedResetToken = crypto.createHash("sha256").update(resetToken).digest("hex")
        const resetTokenExpiry = Date.now() + 15 * 60 * 1000
        user.resetToken = hashedResetToken
        user.resetTokenExpires = resetTokenExpiry
        await user.save()

        // now send mail

        const resetTokenUrl = `${process.env.CLIENT_URL}/forgot-password/${resetToken}`
        // console.log(resetTokenUrl);

        try {
            await sendEmail({ template: forgotPasswordMailTemplate, to: email, subject: "Reset your password", url: resetTokenUrl })
            // console.log("email sent");
        } catch (error) {
            user.resetToken = undefined;
            user.resetTokenExpires = undefined;
            await user.save();

            throw error;
        }

        return res.status(200).json({ success: true, message: "Email sent successfully if exists" })

    } catch (err) {

        // console.log(err);
        return res.status(400).json({ success: false, message: "error occured in processing" })
    }
}


async function VerifyforgotPasswordToken(req, res) {

    const { password, token } = req.body

    console.log(token);
    console.log(password);

    try {
        const hashedToken = crypto.createHash("sha256").update(token).digest("hex")
        console.log("hashedToken :", hashedToken);

        const user = await userModel.findOne({ resetToken: hashedToken })
        if (!user) return res.status(400).json({ success: false, message: "invalid request ! Try again" })

        console.log(user.username)

        if (user.resetTokenExpires < Date.now()) return res.status(400).json({ success: false, message: "invalid Token" })

        if (!password || password.length < 8) {
            return res.status(400).json({
                success: false,
                message: "Password must be at least 8 characters"
            });
        }

        const newPassword = await bycrypt.hash(password, 10)
        // console.log(newPassword);

        user.password = newPassword
        user.resetToken = undefined
        user.resetTokenExpires = undefined
        user.refreshToken = undefined
        await user.save()

        return res.status(200).json({ success: true, message: "Password reset successfully" })
    } catch (err) {
        console.log(err)
        res.status(400).json({ success: false, message: `failed` })
    }
}

module.exports = { verifyEmailToken, forgotPassword, VerifyforgotPasswordToken };