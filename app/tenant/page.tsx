import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { KeyRound, LogOut } from 'lucide-react'
import { signOut } from '@/app/actions/auth'
import { BrandLogo } from '@/components/BrandLogo'
import { ThemeToggle } from '@/components/ThemeToggle'
import {
  TenantDashboardClient,
  type TenantUnit,
} from '@/components/TenantDashboardClient'

export default async function TenantPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('role, name')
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

  const unit = unitData as TenantUnit | null

  const { data: events } = await supabase
    .from('passport_events')
    .select('weight')
    .eq('tenant_id', user.id)

  const score = (events || []).reduce((sum, e) => sum + e.weight, 0)
  const tier = score >= 50 ? 'Gold' : score >= 20 ? 'Silver' : 'Starter'
  const today = new Date().toISOString().split('T')[0]

  return (
    <div className="min-h-screen bg-[#FAFAFA] dark:bg-[#09090B] text-zinc-900 dark:text-zinc-100">
      <header className="sticky top-0 z-20 border-b border-zinc-200/80 dark:border-white/10 bg-[#FAFAFA]/85 dark:bg-[#09090B]/85 backdrop-blur-xl">
        <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
          <BrandLogo badge="Resident Portal" />

          <div className="flex items-center gap-2.5">
            {profile?.name && (
              <span className="hidden sm:inline text-xs text-zinc-500 dark:text-zinc-400">
                Hi, <strong className="text-zinc-900 dark:text-white">{profile.name}</strong>
              </span>
            )}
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

      <main className="max-w-5xl mx-auto px-6 py-8">
        {!unit ? (
          <div className="rounded-2xl border border-dashed border-zinc-300 dark:border-white/15 bg-white dark:bg-[#111113] p-14 text-center space-y-3">
            <div className="h-12 w-12 rounded-2xl bg-zinc-100 dark:bg-white/10 text-zinc-600 dark:text-zinc-300 flex items-center justify-center mx-auto">
              <KeyRound className="h-6 w-6" />
            </div>
            <div className="space-y-1">
              <p className="text-base font-bold text-zinc-950 dark:text-white">
                Not linked to a unit yet
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 max-w-sm mx-auto leading-relaxed">
                Ask your landlord for your unit&apos;s invite link. Once you open it, your rent ledger, AI maintenance portal, and verified Tenant Passport will activate automatically.
              </p>
            </div>
          </div>
        ) : (
          <TenantDashboardClient
            unit={unit}
            userId={user.id}
            score={score}
            tier={tier}
            today={today}
          />
        )}
      </main>
    </div>
  )
}
