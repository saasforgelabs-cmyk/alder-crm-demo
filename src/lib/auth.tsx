import type { Session, User } from '@supabase/supabase-js'
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { goHome } from './router'
import { supabase } from './supabase'

const DEMO_CREDENTIALS = { email: 'demo@aldercrm.dev', password: 'AlderDemo2026!' } as const

interface AuthApi {
  session: Session | null
  user: User | null
  ready: boolean
  signIn(email: string, password: string): Promise<void>
  signUp(email: string, password: string): Promise<{ needsConfirmation: boolean }>
  signInDemo(): Promise<void>
  signOut(): Promise<void>
}

const AuthContext = createContext<AuthApi | null>(null)

function isInvalidCredentials(error: { code?: string; message?: string }) {
  return error.code === 'invalid_credentials' || /invalid login credentials/i.test(error.message ?? '')
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let active = true
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return
      setSession(data.session)
      setReady(true)
    })
    const { data } = supabase.auth.onAuthStateChange((event, next) => {
      // Any sign-out (manual, expired, another tab) lands on `/`.
      if (event === 'SIGNED_OUT') goHome()
      setSession(next)
      setReady(true)
    })
    return () => {
      active = false
      data.subscription.unsubscribe()
    }
  }, [])

  const api = useMemo<AuthApi>(
    () => ({
      session,
      user: session?.user ?? null,
      ready,
      async signIn(email, password) {
        // Reset the route first so the workspace never mounts on a stale route.
        goHome()
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) throw error
        goHome()
      },
      async signUp(email, password) {
        goHome()
        const { data, error } = await supabase.auth.signUp({ email, password })
        if (error) throw error
        // Supabase returns a user with no identities when the email is already registered.
        if (data.user && data.user.identities?.length === 0) {
          throw new Error('An account with this email already exists. Sign in instead.')
        }
        if (data.session) goHome()
        return { needsConfirmation: !data.session }
      },
      async signInDemo() {
        goHome()
        const { error } = await supabase.auth.signInWithPassword(DEMO_CREDENTIALS)
        if (!error) return goHome()
        if (!isInvalidCredentials(error)) throw error
        // First visit ever: create the shared demo account, then enter.
        const { data, error: signUpError } = await supabase.auth.signUp(DEMO_CREDENTIALS)
        if (signUpError) throw signUpError
        if (!data.session) {
          const retry = await supabase.auth.signInWithPassword(DEMO_CREDENTIALS)
          if (retry.error) throw retry.error
        }
        goHome()
      },
      async signOut() {
        const { error } = await supabase.auth.signOut()
        if (error) throw error
        goHome()
      },
    }),
    [session, ready],
  )

  return <AuthContext.Provider value={api}>{children}</AuthContext.Provider>
}

// oxlint-disable-next-line react/only-export-components
export function useAuth(): AuthApi {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
