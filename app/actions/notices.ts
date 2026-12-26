'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

const ALLOWED_CATEGORIES = ['Rule Update', 'Maintenance', 'Policy', 'General'] as const

export type CreateNoticeState = {
  ok?: boolean
  error?: string
}

export async function createNotice(
  _prevState: CreateNoticeState,
  formData: FormData
): Promise<CreateNoticeState> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Authentication required.' }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle()

  if (profile?.role !== 'landlord') {
    return { error: 'Only landlords can publish notices.' }
  }

  const title = String(formData.get('title') || '').trim()
  const body = String(formData.get('body') || '').trim()
  const category = String(formData.get('category') || 'General').trim()
  const rawUnitId = String(formData.get('unitId') || '').trim()
  const isImportant = formData.get('isImportant') === 'on' || formData.get('isImportant') === 'true'

  if (!title || !body) {
    return { error: 'Title and message are required.' }
  }

  if (!ALLOWED_CATEGORIES.includes(category as (typeof ALLOWED_CATEGORIES)[number])) {
    return { error: 'Invalid notice category.' }
  }

  let unitId: string | null = null
  if (rawUnitId && rawUnitId !== 'all') {
    const { data: unit } = await supabase
      .from('units')
      .select('id')
      .eq('id', rawUnitId)
      .eq('landlord_id', user.id)
      .maybeSingle()

    if (!unit) return { error: 'Selected unit not found.' }
    unitId = unit.id
  }

  const { error } = await supabase.from('notices').insert({
    landlord_id: user.id,
    unit_id: unitId,
    title,
    body,
    category,
    is_important: isImportant,
  })

  if (error) {
    return { error: error.message || 'Could not publish notice.' }
  }

  revalidatePath('/landlord')
  revalidatePath('/tenant')
  return { ok: true }
}

export async function acknowledgeNotice(formData: FormData): Promise<void> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return

  const noticeId = String(formData.get('noticeId') || '').trim()
  if (!noticeId) return

  const { data: unit } = await supabase
    .from('units')
    .select('id, landlord_id')
    .eq('tenant_id', user.id)
    .maybeSingle()

  if (!unit) return

  const { data: notice } = await supabase
    .from('notices')
    .select('id, landlord_id, unit_id')
    .eq('id', noticeId)
    .maybeSingle()

  if (!notice || notice.landlord_id !== unit.landlord_id) return
  if (notice.unit_id && notice.unit_id !== unit.id) return

  const now = new Date().toISOString()

  const { data: existing } = await supabase
    .from('notice_acknowledgements')
    .select('id, acknowledged_at')
    .eq('notice_id', notice.id)
    .eq('tenant_id', user.id)
    .maybeSingle()

  if (!existing) {
    await supabase.from('notice_acknowledgements').insert({
      notice_id: notice.id,
      tenant_id: user.id,
      read_at: now,
      acknowledged_at: now,
    })
  } else if (!existing.acknowledged_at) {
    await supabase
      .from('notice_acknowledgements')
      .update({ acknowledged_at: now })
      .eq('id', existing.id)
      .eq('tenant_id', user.id)
  }

  revalidatePath('/tenant')
  revalidatePath('/landlord')
}
