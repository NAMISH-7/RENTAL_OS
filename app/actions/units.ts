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
