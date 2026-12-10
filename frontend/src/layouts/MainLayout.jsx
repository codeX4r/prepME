import { Outlet } from "react-router";
import { Header } from "../header/Header";
import { logout } from "../features/auth/auth.api";

export function MainLayout() {

    async function handleLogout() {
        try {
            await logout();
        } catch (err) {
            console.error(err);
        }
    }
    return (
        <>
            <Header onLogout={handleLogout} />
            <Outlet />
        </>
    );
}