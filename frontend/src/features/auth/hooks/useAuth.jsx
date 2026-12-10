import { useContext, useEffect, useRef } from "react";
import { AuthContext } from "../context/auth.context.jsx";
import { login, register, logout, getme, getProfileApi, updateProfileApi, addProfileItemApi, updateProfileItemApi, deleteProfileItemApi, getProfileSummaryApi } from "../auth.api.js"

export const useAuth = () => {

    const context = useContext(AuthContext)

    if (!context) {
        throw new Error("useAuth must be used within AuthProvider")
    }

    const { user, setUser, loading, setLoading, profile, setProfile } = context
    const mountedRef = useRef(true)


    const handleLogin = async function ({ email, password }) {
        setLoading(true);
        try {
            const data = await login({ email, password });
            setUser(data.user);
            setLoading(false);
        } catch (err) {
            setLoading(false);
            throw err;
        }
    }


    const handleRegister = async function (username, email, password) {
        setLoading(true);
        try {
            const data = await register({ username, email, password });
            setUser(data.user);
            setLoading(false);
        } catch (err) {
            setLoading(false);
            throw err;
        }
    }

    const handleLogout = async function () {
        setLoading(true)
        try {
            await logout()
            setUser(null)
            setProfile(null)
        } catch (err) {
            console.error("logout error:", err)
            throw err
        } finally {
            setLoading(false)
        }
    }

    const fetchProfile = async function () {
        try {
            const data = await getProfileApi()
            if (mountedRef.current) {
                setProfile(data.profile)
            }
            return data.profile
        } catch (err) {
            console.error("fetchProfile error:", err)
            if (mountedRef.current) {
                setProfile(null)
            }
            throw err
        }
    }

    const updateProfile = async function (data) {
        try {
            const response = await updateProfileApi(data)
            if (mountedRef.current) {
                setProfile(response.profile)
            }
            return response.profile
        } catch (err) {
            console.error("updateProfile error:", err)
            throw err
        }
    }

    const addProfileItem = async function (section, item) {
        try {
            const response = await addProfileItemApi(section, item)
            if (mountedRef.current) {
                setProfile(response.profile)
            }
            return response.profile
        } catch (err) {
            console.error("addProfileItem error:", err)
            throw err
        }
    }

    const updateProfileItem = async function (section, itemId, item) {
        try {
            const response = await updateProfileItemApi(section, itemId, item)
            if (mountedRef.current) {
                setProfile(response.profile)
            }
            return response.profile
        } catch (err) {
            console.error("updateProfileItem error:", err)
            throw err
        }
    }

    const deleteProfileItem = async function (section, itemId) {
        try {
            const response = await deleteProfileItemApi(section, itemId)
            if (mountedRef.current) {
                setProfile(response.profile)
            }
            return response.profile
        } catch (err) {
            console.error("deleteProfileItem error:", err)
            throw err
        }
    }

    const getProfileSummary = async function () {
        try {
            const response = await getProfileSummaryApi()
            return response.profileSummary
        } catch (err) {
            console.error("getProfileSummary error:", err)
            throw err
        }
    }

    useEffect(() => {
        mountedRef.current = true

        const getAndSetUser = async () => {
            try {
                setLoading(true)
                const data = await getme()
                if (mountedRef.current) {
                    setUser(data?.user ?? null)
                }
            } catch (err) {
                if (mountedRef.current) {
                    setUser(null)
                }
            } finally {
                if (mountedRef.current) {
                    setLoading(false)
                }
            }
        }
        getAndSetUser()

        return () => {
            mountedRef.current = false
        }
    }, [])

    return {
        user, loading, handleLogin, handleLogout, handleRegister,
        profile, setProfile, fetchProfile, updateProfile,
        addProfileItem, updateProfileItem, deleteProfileItem, getProfileSummary
    }

}