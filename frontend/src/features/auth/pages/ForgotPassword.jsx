import { useNavigate } from "react-router";
import { FaShieldAlt, FaEnvelope, FaArrowRight, FaArrowLeft, FaUserCircle, FaTerminal } from "react-icons/fa";
import { useRef, useState } from "react";
import { forgotPasswordApi } from "../auth.api";


export function ForgotPassword() {
    const navigate = useNavigate();
    const email = useRef(null)
    const [message, setMessage] = useState(" ")
    const [isEmailSent, setIsEmailSent] = useState(false)
    const [isLoading, setIsLoading] = useState(false);

    return (
        <div className="min-h-screen w-full bg-[#050a14] flex flex-col items-center relative overflow-hidden">
            {/* ambient background glow */}
            <div className="pointer-events-none absolute inset-0">
                <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-150 h-150 bg-sky-500/5 rounded-full blur-3xl" />
            </div>

            {/* Main content */}
            <main className="flex-1 w-full flex flex-col items-center justify-center px-6 py-16 relative z-10">
                <div className="w-full max-w-md relative rounded-2xl bg-[#0c1220]/80 border border-white/5 shadow-2xl overflow-hidden">
                    {/* left accent bar */}
                    <div className="absolute left-0 top-0 h-full w-0.75 bg-linear-to-b from-sky-400 via-sky-500 to-sky-600" />

                    <div className="px-8 sm:px-10 pt-12 pb-8">
                        {/* Icon */}
                        <div className="flex justify-center mb-8">
                            <div className="w-20 h-20 rounded-full bg-sky-500/10 border border-sky-400/20 flex items-center justify-center">
                                <FaShieldAlt className="text-sky-400 text-3xl" />
                            </div>
                        </div>

                        {/* Heading */}
                        <h1 className="text-white text-3xl font-bold text-center mb-3">
                            Forgot Password?
                        </h1>
                        <p className="text-slate-400 text-center text-[15px] leading-relaxed mb-8 px-2">
                            Enter your email address and we'll send you a link to reset
                            your password.
                        </p>

                        {/* Form */}
                        <form

                            onSubmit={async (e) => {
                                e.preventDefault()
                                const userMail = (email.current.value);
                                try {
                                    const response = await forgotPasswordApi(userMail)

                                    if (response.data.success) {
                                        setMessage(response.data.message)
                                        setIsEmailSent(true)
                                    }
                                } catch (error) {
                                    setMessage(
                                        error.response?.data?.message ||
                                        "Something went wrong. Please try again."
                                    )
                                }
                            }}

                        >
                            <label className="block text-slate-400 text-xs font-semibold tracking-widest uppercase mb-2">
                                Work Email
                            </label>
                            <div className="flex items-center gap-3 bg-[#0a0f1c] border border-white/10 rounded-xl px-4 py-3.5 mb-6 focus-within:border-sky-400/50 transition-colors">
                                <FaEnvelope className="text-slate-500 text-lg shrink-0" />
                                <input
                                    type="email"
                                    required
                                    ref={email}
                                    placeholder="user@example.com"
                                    className="bg-transparent outline-none text-slate-200 placeholder-slate-500 w-full text-[15px]"
                                />
                            </div>
                            {/* console.log(email.current) */}
                            <button
                                disabled={isEmailSent}
                                type="submit"
                                className="w-full flex items-center justify-center gap-2 bg-sky-400 hover:bg-sky-300 active:bg-sky-500 transition-colors text-[#0a1420] font-semibold text-[15px] rounded-xl py-3.5 mb-6"
                            >
                                {isEmailSent ? "Check your inbox" : "Send Reset Link"}
                                <FaArrowRight className="text-sm" />
                            </button>



                            <button
                                type="button"
                                className="w-full flex items-center justify-center gap-2 text-slate-400 hover:text-slate-200 transition-colors text-sm font-medium tracking-wide"
                                onClick={() => navigate("/auth")}
                            >
                                <FaArrowLeft className="text-xs" />
                                Back to Login
                            </button>
                        </form>
                    </div>
                </div>
            </main>
        </div>
    );
}