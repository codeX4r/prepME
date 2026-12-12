import { Outlet } from "react-router";
import { Header } from "../header/Header";
import { useAuth } from "../features/auth/hooks/useAuth.jsx";

export function MainLayout() {
    const { handleLogout } = useAuth();

    return (
        <>
            <Header onLogout={handleLogout} />
            <Outlet />
        </>
    );
}