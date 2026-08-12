import { useNavigate, useParams } from "react-router"
import React, { useState, useMemo } from "react";
import { FaLock, FaEye, FaEyeSlash, FaCheckCircle, FaUndo } from "react-icons/fa";
import { newPasswordApi } from "../auth.api"

export const ResetPassword = () => {

    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);
    const navigate = useNavigate()


    const strength = useMemo(() => {
        let score = 0;
        if (password.length >= 8) score++;
        if (/[A-Z]/.test(password)) score++;
        if (/[0-9]/.test(password)) score++;
        if (/[^A-Za-z0-9]/.test(password)) score++;

        if (password.length === 0) return { label: "Weak", pct: 8, color: "bg-sky-400", text: "text-sky-400" };
        if (score <= 1) return { label: "Weak", pct: 25, color: "bg-red-500", text: "text-red-400" };
        if (score === 2) return { label: "Fair", pct: 50, color: "bg-yellow-500", text: "text-yellow-400" };
        if (score === 3) return { label: "Good", pct: 75, color: "bg-sky-400", text: "text-sky-400" };
        return { label: "Strong", pct: 100, color: "bg-green-500", text: "text-green-400" };
    }, [password]);

    const meetsMin = password.length >= 8;

    const passwordsMatch = confirmPassword.length === 0 || confirmPassword === password;

    const { token } = useParams()

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (password.length < 8) return;
        if (!passwordsMatch || confirmPassword.length === 0) return;

        try {
            const response = await newPasswordApi(password, token)
            if (response.data.success) navigate("/auth")
        } catch (error) {
            // console.log(error);
        }
    }
    return (
        <>
            <div className="min-h-screen w-full flex items-center justify-center bg-[#0a0e17] p-6">
                <div className="w-full max-w-sm rounded-2xl border border-white/5 bg-[#0d1220] p-8 shadow-2xl">
                    {/* Icon */}
                    <div className="flex justify-center mb-6">
                        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-sky-900/40 ring-1 ring-sky-500/20">
                            <FaUndo className="h-6 w-6 text-sky-400" />
                        </div>
                    </div>

                    {/* Heading */}
                    <h1 className="text-center text-2xl font-bold text-slate-100">
                        Reset Your Password
                    </h1>
                    <p className="mt-2 text-center text-sm text-slate-400">
                        Create a new, strong password to secure your account.
                    </p>

                    <form onSubmit={handleSubmit} className="mt-7 space-y-5">
                        {/* New Password */}
                        <div>
                            <label className="mb-2 block text-xs font-semibold tracking-wide text-slate-300">
                                New Password
                            </label>
                            <div className="relative flex items-center rounded-xl border border-white/10 bg-[#0a0e17] px-4 py-3">
                                <FaLock className="h-4 w-4 text-slate-500 shrink-0" />
                                <input
                                    type={showPassword ? "text" : "password"}
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="••••••••"
                                    className="ml-3 w-full bg-transparent text-sm text-slate-200 placeholder-slate-600 outline-none"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword((v) => !v)}
                                    className="shrink-0 text-slate-500 hover:text-slate-300 transition-colors"
                                    aria-label={showPassword ? "Hide password" : "Show password"}
                                >
                                    {showPassword ? (
                                        <FaEyeSlash className="h-4 w-4" />
                                    ) : (
                                        <FaEye className="h-4 w-4" />
                                    )}
                                </button>
                            </div>
                        </div>

                        {/* Password Strength */}
                        <div className="rounded-xl bg-white/4 p-4">
                            <div className="flex items-center justify-between">
                                <span className="text-sm font-medium text-slate-300">
                                    Password Strength
                                </span>
                                <span className={`text-sm font-semibold ${strength.text}`}>
                                    {strength.label}
                                </span>
                            </div>
                            <div className="mt-3 h-1.5 w-full rounded-full bg-white/10">
                                <div
                                    className={`h-1.5 rounded-full transition-all duration-300 ${strength.color}`}
                                    style={{ width: `${strength.pct}%` }}
                                />
                            </div>
                            <div className="mt-3 flex items-center gap-2">
                                <FaCheckCircle
                                    className={`h-3.5 w-3.5 ${meetsMin ? "text-sky-400" : "text-slate-600"
                                        }`}
                                />
                                <span className="text-xs text-slate-400">
                                    Minimum 8 characters
                                </span>
                            </div>
                        </div>

                        {/* Confirm Password */}
                        <div>
                            <label className="mb-2 block text-xs font-semibold tracking-wide text-slate-300">
                                Confirm New Password
                            </label>
                            <div className="relative flex items-center rounded-xl border border-white/10 bg-[#0a0e17] px-4 py-3">
                                <FaLock className="h-4 w-4 text-slate-500 shrink-0" />
                                <input
                                    type={showConfirm ? "text" : "password"}
                                    value={confirmPassword}
                                    onChange={(e) => setConfirmPassword(e.target.value)}
                                    placeholder="••••••••"
                                    className="ml-3 w-full bg-transparent text-sm text-slate-200 placeholder-slate-600 outline-none"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowConfirm((v) => !v)}
                                    className="shrink-0 text-slate-500 hover:text-slate-300 transition-colors"
                                    aria-label={showConfirm ? "Hide password" : "Show password"}
                                >
                                    {showConfirm ? (
                                        <FaEyeSlash className="h-4 w-4" />
                                    ) : (
                                        <FaEye className="h-4 w-4" />
                                    )}
                                </button>
                            </div>
                        </div>

                        {!passwordsMatch && (
                            <p className="text-xs font-semibold tracking-wide text-red-300">
                                Passwords don't match
                            </p>
                        )}

                        {/* Submit */}
                        <button
                            type="submit"
                            disabled={!passwordsMatch || password.length < 8 || confirmPassword.length === 0}
                            className="w-full rounded-xl bg-sky-500 py-3.5 text-sm font-bold text-white shadow-lg shadow-sky-500/20 transition-colors hover:bg-sky-400 active:bg-sky-600 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-sky-500"
                        >
                            Reset Password
                        </button>
                    </form>
                </div>
            </div>
        </>
    )
}