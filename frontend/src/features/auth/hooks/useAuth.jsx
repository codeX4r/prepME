import { useContext, useEffect, useRef, useCallback } from "react";
import { AuthContext } from "../context/auth.context.jsx";
import { login, register, logout, getme, getProfileApi, updateProfileApi, addProfileItemApi, updateProfileItemApi, deleteProfileItemApi, getProfileSummaryApi } from "../auth.api.js"

export const useAuth = () => {

    const context = useContext(AuthContext)

    if (!context) {
        throw new Error("useAuth must be used within AuthProvider")
    }

    const { user, setUser, loading, setLoading, profile, setProfile, profileFetched, setProfileFetched, profileLoading, setProfileLoading } = context
    const mountedRef = useRef(true)


    const handleLogin = useCallback(async function ({ email, password }) {
        setLoading(true);
        try {
            const data = await login({ email, password });
            setUser(data.user);
            setLoading(false);
        } catch (err) {
            setLoading(false);
            throw err;
        }
    }, [setLoading, setUser])


    const handleRegister = useCallback(async function (username, email, password) {
        setLoading(true);
        try {
            const data = await register({ username, email, password });
            setUser(data.user);
            setLoading(false);
        } catch (err) {
            setLoading(false);
            throw err;
        }
    }, [setLoading, setUser])

    const handleLogout = useCallback(async function () {
        setLoading(true)
        try {
            await logout()
            setUser(null)
            setProfile(null)
            setProfileFetched(false)
        } catch (err) {
            console.error("logout error:", err)
            throw err
        } finally {
            setLoading(false)
        }
    }, [setLoading, setUser, setProfile, setProfileFetched])

    const fetchProfile = useCallback(async function () {
        try {
            setProfileLoading(true)
            const data = await getProfileApi()
            if (mountedRef.current) {
                setProfile(data.profile)
                setProfileFetched(true)
            }
            return data.profile
        } catch (err) {
            console.error("fetchProfile error:", err)
            if (mountedRef.current) {
                setProfile(null)
                setProfileFetched(true)
            }
            throw err
        } finally {
            if (mountedRef.current) {
                setProfileLoading(false)
            }
        }
    }, [setProfile, setProfileFetched, setProfileLoading])

    const updateProfile = useCallback(async function (data) {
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
    }, [setProfile])

    const addProfileItem = useCallback(async function (section, item) {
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
    }, [setProfile])

    const updateProfileItem = useCallback(async function (section, itemId, item) {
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
    }, [setProfile])

    const deleteProfileItem = useCallback(async function (section, itemId) {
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
    }, [setProfile])

    const getProfileSummary = useCallback(async function () {
        try {
            const response = await getProfileSummaryApi()
            return response.profileSummary
        } catch (err) {
            console.error("getProfileSummary error:", err)
            throw err
        }
    }, [])

    useEffect(() => {
        mountedRef.current = true

        // Skip re-fetch when user is already hydrated (another useAuth instance
        // loaded it). Prevents a setLoading(true) spike that unmounts this
        // component via Secured and causes an infinite mount/unmount loop.
        if (user) {
            setLoading(false)
            return
        }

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
    }, [setLoading, setUser, user])

    // Fetch profile only once when user becomes available
    useEffect(() => {
        if (user && !profileFetched && !profileLoading) {
            fetchProfile()
        }
    }, [user, profileFetched, profileLoading, fetchProfile])

    return {
        user, loading, handleLogin, handleLogout, handleRegister,
        profile, setProfile, fetchProfile, updateProfile,
        addProfileItem, updateProfileItem, deleteProfileItem, getProfileSummary,
        profileLoading
    }

}