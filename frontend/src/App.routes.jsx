import { createBrowserRouter } from "react-router";
import { MainLayout } from "./layouts/MainLayout";
import Auth from "./features/auth/pages/Auth.jsx";
import { Secured } from "./features/auth/pages/Secured.jsx";
import { Home } from "./features/interview/pages/Home.jsx";
import InterviewReport from "./features/interview/pages/InterviewReport.jsx";
import { LandingPage } from "./features/interview/pages/landing.jsx";
import { VerifyEmailPage } from "./features/auth/pages/VerifyEmailPage.jsx";
import { ForgotPassword } from "./features/auth/pages/ForgotPassword.jsx";
import { ResetPassword } from "./features/auth/pages/ResetPassword.jsx";
import Profile from "./features/auth/pages/Profile.jsx";
import { ResumeManagement } from "./features/resume/pages/ResumeManagement.jsx";
import { ResumeProvider } from "./features/resume/context/resume.context.jsx";

export const router = createBrowserRouter([
    {
        path: "/",
        element: <LandingPage />,
    },
    {
        path: "/auth",
        element: <Auth />,
    },

    {
        path: "/verify-email/:token",
        element: <VerifyEmailPage />
    },

    {
        path: "/forgot-password",
        element: <ForgotPassword />,

    },
    {
        path: "/forgot-password/:token",
        element: <ResetPassword />
    },
    {
        element: (
            <Secured>
                <MainLayout />
            </Secured>
        ),
        children: [
            {
                path: "/prepME",
                element: <Home />,
            },
            {
                path: "/interview/:interviewId",
                element: <InterviewReport />,
            },
            {
                path: "/profile",
                element: <Profile />,
            },
            {
                path: "/resume",
                element: (
                    <ResumeProvider>
                        <ResumeManagement />
                    </ResumeProvider>
                ),
            }

        ],
    },
]);