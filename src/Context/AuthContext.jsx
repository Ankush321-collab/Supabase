import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { supabase } from "../lib/supabaseClient";

const AuthContext = createContext();

export const AuthContextProvider = ({ children }) => {
    const [user, setUser] = useState(null)
    const [session, setSession] = useState(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        let isMounted = true

        const loadSession = async () => {
            const { data, error } = await supabase.auth.getSession()
            if (error) {
                console.error('Failed to load session:', error.message)
            }
            if (isMounted) {
                setSession(data.session ?? null)
                setUser(data.session?.user ?? null)
                setLoading(false)
            }
        }

        loadSession()

        const { data: authListener } = supabase.auth.onAuthStateChange((_, nextSession) => {
            setSession(nextSession)
            setUser(nextSession?.user ?? null)
            setLoading(false)
        })

        return () => {
            isMounted = false
            authListener?.subscription?.unsubscribe()
        }
    }, [])

    const value = useMemo(
        () => ({
            user,
            session,
            loading,
            signUp: async (email, password, username) => {
                return supabase.auth.signUp({
                    email,
                    password,
                    options: username ? { data: { username } } : undefined,
                })
            },
            signIn: async (email, password) => {
                return supabase.auth.signInWithPassword({ email, password })
            },
            signInWithProvider: async (provider) => {
                return supabase.auth.signInWithOAuth({ provider })
            },
            signOut: async () => {
                return supabase.auth.signOut()
            },
        }),
        [user, session, loading]
    )

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const authuser = () => useContext(AuthContext)