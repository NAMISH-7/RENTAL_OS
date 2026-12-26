'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export type MessageRecord = {
  id: string
  unit_id: string
  sender_id: string
  receiver_id: string
  content: string
  read_at: string | null
  created_at: string
}

export async function sendMessage(
  unitId: string,
  rawContent: string
): Promise<{ message?: MessageRecord; error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Authentication required.' }

  const content = rawContent.trim()
  if (!unitId || !content) {
    return { error: 'Message cannot be empty.' }
  }

  const { data: unit } = await supabase
    .from('units')
    .select('id, landlord_id, tenant_id')
    .eq('id', unitId)
    .maybeSingle()

  if (!unit || !unit.tenant_id) {
    return { error: 'Active tenancy not found for this unit.' }
  }

  let receiverId: string | null = null
  if (unit.landlord_id === user.id) {
    receiverId = unit.tenant_id
  } else if (unit.tenant_id === user.id) {
    receiverId = unit.landlord_id
  } else {
    return { error: 'Access denied.' }
  }

  const { data: inserted, error } = await supabase
    .from('messages')
    .insert({
      unit_id: unit.id,
      sender_id: user.id,
      receiver_id: receiverId,
      content,
    })
    .select('*')
    .single()

  if (error || !inserted) {
    return { error: error?.message || 'Could not send message.' }
  }

  revalidatePath('/landlord')
  revalidatePath('/tenant')
  return { message: inserted as MessageRecord }
}

export async function markThreadRead(unitId: string): Promise<void> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user || !unitId) return

  await supabase
    .from('messages')
    .update({ read_at: new Date().toISOString() })
    .eq('unit_id', unitId)
    .eq('receiver_id', user.id)
    .is('read_at', null)
}
