import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { supabase } from '../services/supabase.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [ready, setReady] = useState(false)
  const [recovery, setRecovery] = useState(false)

  useEffect(() => {
    if (!supabase) {
      setUser({ id: 'local-user', email: 'you@myorbit.app', user_metadata: { full_name: localStorage.getItem('myorbit:profile-name') || 'there' } })
      setReady(true)
      return undefined
    }

    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null)
      setReady(true)
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null)
      if (event === 'PASSWORD_RECOVERY') setRecovery(true)
      if (event === 'SIGNED_OUT') setRecovery(false)
    })
    return () => subscription.unsubscribe()
  }, [])

  const value = useMemo(() => ({
    user,
    ready,
    recovery,
    configured: Boolean(supabase),
    signIn: (email, password) => supabase.auth.signInWithPassword({ email, password }),
    signUp: (email, password, name) => supabase.auth.signUp({ email, password, options: { data: { full_name: name } } }),
    resetPassword: (email) => supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/` }),
    setPassword: (password) => supabase.auth.updateUser({ password }),
    updateProfile: async (name) => {
      if (!supabase) {
        localStorage.setItem('myorbit:profile-name', name)
        setUser((current) => ({ ...current, user_metadata: { ...current.user_metadata, full_name: name } }))
        return { error: null }
      }
      const { data, error } = await supabase.auth.updateUser({ data: { full_name: name } })
      if (error) return { error }
      const { error: profileError } = await supabase.from('profiles').update({ full_name: name }).eq('user_id', data.user.id)
      return { error: profileError }
    },
    signOut: () => supabase?.auth.signOut(),
  }), [user, ready, recovery])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  return useContext(AuthContext)
}