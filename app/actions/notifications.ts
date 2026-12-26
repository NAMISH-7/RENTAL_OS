'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export async function markNotificationRead(key: string): Promise<void> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user || !key) return

  await supabase.from('notification_reads').upsert(
    {
      user_id: user.id,
      notification_key: key,
      read_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,notification_key' }
  )

  revalidatePath('/landlord')
  revalidatePath('/tenant')
}

export async function markAllNotificationsRead(keys: string[]): Promise<void> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return

  const now = new Date().toISOString()

  if (keys.length > 0) {
    const rows = keys.map((notification_key) => ({
      user_id: user.id,
      notification_key,
      read_at: now,
    }))
    await supabase
      .from('notification_reads')
      .upsert(rows, { onConflict: 'user_id,notification_key' })
  }

  // Also mark incoming messages as read so message badges stay synced
  await supabase
    .from('messages')
    .update({ read_at: now })
    .eq('receiver_id', user.id)
    .is('read_at', null)

  revalidatePath('/landlord')
  revalidatePath('/tenant')
}
