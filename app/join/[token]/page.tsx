import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { AlertCircle, ArrowLeft, ShieldAlert } from 'lucide-react'
import { BrandLogo } from '@/components/BrandLogo'
import { ThemeToggle } from '@/components/ThemeToggle'

function JoinStatusCard({
  title,
  message,
  ctaHref,
  ctaLabel,
  icon = 'alert',
}: {
  title: string
  message: string
  ctaHref: string
  ctaLabel: string
  icon?: 'alert' | 'shield'
}) {
  return (
    <div className="min-h-screen bg-[#FAFAFA] dark:bg-[#09090B] flex flex-col justify-between p-6">
      <div className="max-w-xl w-full mx-auto flex items-center justify-between">
        <BrandLogo />
        <ThemeToggle />
      </div>

      <main className="max-w-md w-full mx-auto my-auto py-12">
        <div className="rounded-2xl border border-zinc-200/90 dark:border-white/10 bg-white dark:bg-[#111113] p-8 shadow-sm text-center space-y-5">
          <div className="h-12 w-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto">
            {icon === 'shield' ? (
              <ShieldAlert className="h-6 w-6" />
            ) : (
              <AlertCircle className="h-6 w-6" />
            )}
          </div>
          <div className="space-y-1.5">
            <h1 className="text-lg font-bold text-zinc-950 dark:text-white">{title}</h1>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">{message}</p>
          </div>
          <Link
            href={ctaHref}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 px-4 py-2.5 text-xs font-semibold hover:bg-zinc-800 dark:hover:bg-zinc-200 transition"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{ctaLabel}</span>
          </Link>
        </div>
      </main>

      <div />
    </div>
  )
}

export default async function JoinUnitPage({
  params,
}: {
  params: Promise<{ token: string }>
}) {
  const { token } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect(`/signup?next=/join/${token}`)
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle()

  if (profile?.role !== 'tenant') {
    return (
      <JoinStatusCard
        icon="shield"
        title="Tenant account required"
        message="Invite links can only be claimed by tenant accounts. Sign in with a tenant account or return to your landlord workspace."
        ctaHref="/landlord"
        ctaLabel="Back to Landlord Dashboard"
      />
    )
  }

  const { data: unit } = await supabase
    .from('units')
    .select('id, label, rent, tenant_id')
    .eq('invite_token', token)
    .maybeSingle()

  if (!unit) {
    return (
      <JoinStatusCard
        title="Invalid invite link"
        message="This unit invite token could not be found or may have expired. Ask your landlord for a fresh link."
        ctaHref="/tenant"
        ctaLabel="Go to Resident Portal"
      />
    )
  }

  if (unit.tenant_id && unit.tenant_id !== user.id) {
    return (
      <JoinStatusCard
        title="Unit already occupied"
        message="This unit has already been claimed by another tenant. Contact your landlord if you believe this is a mistake."
        ctaHref="/tenant"
        ctaLabel="Go to Resident Portal"
      />
    )
  }

  if (!unit.tenant_id) {
    await supabase
      .from('units')
      .update({ tenant_id: user.id })
      .eq('id', unit.id)

    const dueDate = new Date()
    dueDate.setDate(dueDate.getDate() + 5)

    await supabase.from('payments').insert({
      unit_id: unit.id,
      tenant_id: user.id,
      amount: unit.rent,
      due_date: dueDate.toISOString().split('T')[0],
    })
  }

  redirect('/tenant')
}
