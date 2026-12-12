import { createContext, useState, useCallback, useContext } from "react";
import { logout } from "../auth.api.js";

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {

    const [user, setUser] = useState(null);
    const [profile, setProfile] = useState(null);
    const [profileFetched, setProfileFetched] = useState(false);
    const [profileLoading, setProfileLoading] = useState(false);
    const [loading, setLoading] = useState(true);

    const resetAuthState = useCallback(() => {
        setUser(null);
        setProfile(null);
        setProfileFetched(false);
        setProfileLoading(false);
        setLoading(false);
    }, []);

    return (
        <AuthContext.Provider
            value={{
                user,
                setUser,
                profile,
                setProfile,
                profileFetched,
                setProfileFetched,
                profileLoading,
                setProfileLoading,
                loading,
                setLoading,
                resetAuth: resetAuthState
            }}
        >
            {children}
        </AuthContext.Provider>
    );
};