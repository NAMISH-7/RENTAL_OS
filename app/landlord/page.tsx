import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import {
  LandlordDashboardClient,
  type LandlordUnit,
} from '@/components/LandlordDashboardClient'
import type { DocumentRow } from '@/components/DocumentsVaultPanel'
import type { NoticeRow } from '@/components/LandlordNoticesPanel'
import type { MessageRecord } from '@/app/actions/messages'

export default async function LandlordPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('role, name')
    .eq('id', user.id)
    .maybeSingle()

  if (profile?.role === 'tenant') redirect('/tenant')

  const { data: units } = await supabase
    .from('units')
    .select(
      '*, tenant:tenant_id(name, email), payments(id, amount, due_date, paid_at), maintenance_tickets(id, description, category, urgency, ai_advice, status, photo_url), inspections(id, type, notes, ai_report, photo_url, created_at), leases(id, ai_summary, red_flags, created_at)'
    )
    .eq('landlord_id', user.id)
    .order('created_at', { ascending: false })

  const unitList = (units || []) as LandlordUnit[]
  const unitIds = unitList.map((u) => u.id)

  const [
    { data: docsData },
    { data: noticesData },
    { data: messagesData },
    { data: readsData },
  ] = await Promise.all([
    unitIds.length > 0
      ? supabase
          .from('documents')
          .select('id, unit_id, title, category, file_path, file_type, uploaded_by, created_at')
          .in('unit_id', unitIds)
          .order('created_at', { ascending: false })
      : Promise.resolve({ data: [] }),
    supabase
      .from('notices')
      .select(
        'id, landlord_id, unit_id, title, body, category, is_important, created_at, notice_acknowledgements(id, notice_id, tenant_id, read_at, acknowledged_at)'
      )
      .eq('landlord_id', user.id)
      .order('created_at', { ascending: false }),
    unitIds.length > 0
      ? supabase
          .from('messages')
          .select('id, unit_id, sender_id, receiver_id, content, read_at, created_at')
          .in('unit_id', unitIds)
          .order('created_at', { ascending: true })
      : Promise.resolve({ data: [] }),
    supabase
      .from('notification_reads')
      .select('notification_key')
      .eq('user_id', user.id),
  ])

  const readNotificationKeys = (readsData || []).map(
    (r: { notification_key: string }) => r.notification_key
  )

  const today = new Date().toISOString().split('T')[0]

  return (
    <LandlordDashboardClient
      currentUserId={user.id}
      units={unitList}
      documents={(docsData || []) as DocumentRow[]}
      notices={(noticesData || []) as NoticeRow[]}
      messages={(messagesData || []) as MessageRecord[]}
      readNotificationKeys={readNotificationKeys}
      today={today}
      userName={profile?.name || ''}
    />
  )
}
