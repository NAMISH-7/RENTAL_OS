'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export async function createUnit(formData: FormData): Promise<void> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle()

  if (profile?.role !== 'landlord') return

  const label = String(formData.get('label') || '').trim()
  const rent = Number(formData.get('rent') || 0)
  const deposit = Number(formData.get('deposit') || 0)
  if (!label || rent <= 0) return

  await supabase.from('units').insert({
    landlord_id: user.id,
    label,
    rent,
    deposit,
  })

  revalidatePath('/landlord')
}

export type LinkTenantCodeState = {
  ok?: boolean
  error?: string
  tenantName?: string
}

export async function linkTenantByCode(
  _prevState: LinkTenantCodeState,
  formData: FormData
): Promise<LinkTenantCodeState> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Please sign in again.' }

  const unitId = String(formData.get('unitId') || '').trim()
  const code = String(formData.get('code') || '').trim().toUpperCase()

  if (!unitId || !code) {
    return { error: 'Please enter a valid tenant code (e.g. TNT-XXXX-XXXX).' }
  }

  const { data, error } = await supabase.rpc('link_tenant_by_code', {
    p_unit_id: unitId,
    p_code: code,
  })

  if (error) {
    return { error: error.message || 'Could not link tenant by code.' }
  }

  const result = data as { ok?: boolean; error?: string; tenant_name?: string } | null
  if (!result?.ok) {
    return { error: result?.error || 'Invalid tenant code.' }
  }

  revalidatePath('/landlord')
  revalidatePath('/tenant')

  return { ok: true, tenantName: result.tenant_name }
}
