import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import {
  LandlordDashboardClient,
  type LandlordUnit,
} from '@/components/LandlordDashboardClient'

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

  const today = new Date().toISOString().split('T')[0]
  const unitList = (units || []) as LandlordUnit[]

  return (
    <LandlordDashboardClient
      units={unitList}
      today={today}
      userName={profile?.name || ''}
    />
  )
}
