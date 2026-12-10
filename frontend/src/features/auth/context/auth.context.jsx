import { createContext, useState, useCallback } from "react";

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {

    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    const resetAuth = useCallback(() => {
        setUser(null);
        setLoading(false);
    }, []);

    return (
        <AuthContext.Provider
            value={{
                user,
                setUser,
                loading,
                setLoading,
                resetAuth
            }}
        >
            {children}
        </AuthContext.Provider>
    );
};