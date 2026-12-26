'use server'

import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'

export type AuthState = {
  error?: string
}

function getSafeRedirectPath(rawNext: string, role?: string | null): string {
  const trimmed = rawNext.trim()
  if (trimmed.startsWith('/') && !trimmed.startsWith('//') && trimmed !== '/') {
    return trimmed
  }
  if (role === 'landlord') return '/landlord'
  if (role === 'tenant') return '/tenant'
  return '/'
}

export async function signUp(_prevState: AuthState, formData: FormData): Promise<AuthState> {
  const supabase = await createClient()
  const name = String(formData.get('name') || '').trim()
  const email = String(formData.get('email') || '').trim()
  const password = String(formData.get('password') || '')
  const role = String(formData.get('role') || '')
  const next = String(formData.get('next') || '')

  if (!name || !email || !password || !['landlord', 'tenant'].includes(role)) {
    return { error: 'All fields are required.' }
  }

  const { data, error } = await supabase.auth.signUp({ email, password })
  if (error) return { error: error.message }
  if (!data.user) return { error: 'Signup failed.' }

  const { error: profileError } = await supabase.from('profiles').insert({
    id: data.user.id,
    name,
    email,
    role,
  })
  if (profileError) return { error: profileError.message }

  redirect(getSafeRedirectPath(next, role))
}

export async function signIn(_prevState: AuthState, formData: FormData): Promise<AuthState> {
  const supabase = await createClient()
  const email = String(formData.get('email') || '').trim()
  const password = String(formData.get('password') || '')
  const next = String(formData.get('next') || '')

  if (!email || !password) {
    return { error: 'Email and password are required.' }
  }

  const { data, error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) return { error: error.message }

  let role: string | null = null
  if (data.user) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', data.user.id)
      .maybeSingle()
    role = profile?.role ?? null
  }

  redirect(getSafeRedirectPath(next, role))
}

export async function signOut() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect('/login')
}
