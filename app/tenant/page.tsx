import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { KeyRound, LogOut } from 'lucide-react'
import { signOut } from '@/app/actions/auth'
import { BrandLogo } from '@/components/BrandLogo'
import { ThemeToggle } from '@/components/ThemeToggle'
import { NotificationBell } from '@/components/NotificationBell'
import { TenantCodeCard } from '@/components/TenantCodeCard'
import {
  TenantDashboardClient,
  type TenantUnit,
} from '@/components/TenantDashboardClient'
import type { DocumentRow } from '@/components/DocumentsVaultPanel'
import type { NoticeRow } from '@/components/LandlordNoticesPanel'
import type { MessageRecord } from '@/app/actions/messages'

export default async function TenantPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('role, name, tenant_code')
    .eq('id', user.id)
    .maybeSingle()

  if (profile?.role === 'landlord') redirect('/landlord')

  const { data: unitData } = await supabase
    .from('units')
    .select(
      '*, landlord:landlord_id(name, email), payments(id, amount, due_date, paid_at), maintenance_tickets(id, description, category, urgency, ai_advice, status, photo_url, created_at)'
    )
    .eq('tenant_id', user.id)
    .maybeSingle()

  const unit = unitData as (TenantUnit & { landlord_id?: string }) | null

  const [{ data: events }, { data: readsData }] = await Promise.all([
    supabase
      .from('passport_events')
      .select('weight')
      .eq('tenant_id', user.id),
    supabase
      .from('notification_reads')
      .select('notification_key')
      .eq('user_id', user.id),
  ])

  const readNotificationKeys = (readsData || []).map(
    (r: { notification_key: string }) => r.notification_key
  )

  let documents: DocumentRow[] = []
  let notices: NoticeRow[] = []
  let messages: MessageRecord[] = []

  if (unit) {
    const [{ data: docsData }, { data: noticesData }, { data: msgsData }] = await Promise.all([
      supabase
        .from('documents')
        .select('id, unit_id, title, category, file_path, file_type, uploaded_by, created_at')
        .eq('unit_id', unit.id)
        .order('created_at', { ascending: false }),
      supabase
        .from('notices')
        .select(
          'id, landlord_id, unit_id, title, body, category, is_important, created_at, notice_acknowledgements(id, notice_id, tenant_id, read_at, acknowledged_at)'
        )
        .eq('landlord_id', unit.landlord_id || '')
        .or(`unit_id.is.null,unit_id.eq.${unit.id}`)
        .order('created_at', { ascending: false }),
      supabase
        .from('messages')
        .select('id, unit_id, sender_id, receiver_id, content, read_at, created_at')
        .eq('unit_id', unit.id)
        .order('created_at', { ascending: true }),
    ])

    documents = (docsData || []) as DocumentRow[]
    notices = (noticesData || []) as NoticeRow[]
    messages = (msgsData || []) as MessageRecord[]
  }

  const score = (events || []).reduce((sum, e) => sum + e.weight, 0)
  const tier = score >= 50 ? 'Gold' : score >= 20 ? 'Silver' : 'Starter'
  const today = new Date().toISOString().split('T')[0]
  const tenantCode = (profile as { tenant_code?: string | null } | null)?.tenant_code ?? null
  const userName = profile?.name || ''

  if (!unit) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] dark:bg-[#09090B] text-zinc-900 dark:text-zinc-100">
        <header className="sticky top-0 z-20 border-b border-zinc-200/80 dark:border-white/10 bg-[#FAFAFA]/85 dark:bg-[#09090B]/85 backdrop-blur-xl">
          <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
            <BrandLogo badge="Resident Portal" />

            <div className="flex items-center gap-2.5">
              {userName && (
                <span className="hidden sm:inline text-xs text-zinc-500 dark:text-zinc-400">
                  Hi, <strong className="text-zinc-900 dark:text-white">{userName}</strong>
                </span>
              )}
              <NotificationBell userId={user.id} items={[]} />
              <ThemeToggle />
              <form action={signOut}>
                <button className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200/90 dark:border-white/10 bg-white dark:bg-[#111113] px-3 py-2 text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-50 dark:hover:bg-white/10 cursor-pointer transition">
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Log out</span>
                </button>
              </form>
            </div>
          </div>
        </header>

        <main className="max-w-5xl mx-auto px-6 py-8 space-y-4">
          <div className="rounded-2xl border border-dashed border-zinc-300 dark:border-white/15 bg-white dark:bg-[#111113] p-12 text-center space-y-3">
            <div className="h-12 w-12 rounded-2xl bg-zinc-100 dark:bg-white/10 text-zinc-600 dark:text-zinc-300 flex items-center justify-center mx-auto">
              <KeyRound className="h-6 w-6" />
            </div>
            <div className="space-y-1">
              <p className="text-base font-bold text-zinc-950 dark:text-white">
                Not linked to a unit yet
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 max-w-md mx-auto leading-relaxed">
                Open an invite link from your landlord, or share your private Tenant Code below so your landlord can link you directly to your unit.
              </p>
            </div>
          </div>

          <TenantCodeCard tenantCode={tenantCode} />
        </main>
      </div>
    )
  }

  return (
    <TenantDashboardClient
      unit={unit}
      userId={user.id}
      userName={userName}
      tenantCode={tenantCode}
      documents={documents}
      notices={notices}
      messages={messages}
      readNotificationKeys={readNotificationKeys}
      score={score}
      tier={tier}
      today={today}
    />
  )
}
