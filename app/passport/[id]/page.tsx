import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { ShieldCheck, CheckCircle2, ArrowLeft } from 'lucide-react'
import { BrandLogo } from '@/components/BrandLogo'
import { ThemeToggle } from '@/components/ThemeToggle'
import { CopyLinkButton } from '@/components/CopyLinkButton'
import { FadeIn } from '@/components/MotionPrimitives'

type PassportEvent = {
  id: string
  weight: number
  reason?: string | null
  event_type?: string | null
  created_at: string
}

export default async function PassportPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, name, role')
    .eq('id', id)
    .maybeSingle()

  if (!profile || profile.role !== 'tenant') notFound()

  const { data: events } = await supabase
    .from('passport_events')
    .select('*')
    .eq('tenant_id', id)
    .order('created_at', { ascending: false })

  const eventList = (events || []) as PassportEvent[]
  const score = eventList.reduce((sum, e) => sum + e.weight, 0)
  const onTimeCount = eventList.filter((e) => e.weight >= 10).length
  const tier = score >= 50 ? 'Gold' : score >= 20 ? 'Silver' : 'Starter'
  const progressPct = Math.min(100, Math.round((score / 50) * 100))

  return (
    <div className="min-h-screen bg-[#FAFAFA] dark:bg-[#09090B] text-zinc-900 dark:text-zinc-100 py-10 px-6">
      <main className="max-w-xl mx-auto space-y-6">
        <div className="flex items-center justify-between gap-3">
          <BrandLogo size="sm" />
          <div className="flex items-center gap-2">
            <CopyLinkButton
              path={`/passport/${id}`}
              label="Share Passport"
              copiedLabel="Link copied!"
            />
            <ThemeToggle />
            <Link
              href="/"
              className="inline-flex items-center gap-1 rounded-xl border border-zinc-200/90 dark:border-white/10 bg-white dark:bg-[#111113] px-3 py-2 text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white transition"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Home</span>
            </Link>
          </div>
        </div>

        <FadeIn>
          {/* Hero Passport Card */}
          <div className="rounded-3xl bg-gradient-to-br from-white via-white to-indigo-50/70 dark:from-zinc-950 dark:via-[#111113] dark:to-indigo-950/60 text-zinc-950 dark:text-white p-7 shadow-sm dark:shadow-xl border border-zinc-200/90 dark:border-white/10 space-y-6">
            <div className="flex items-center justify-between">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                <ShieldCheck className="h-4 w-4" />
                <span>Verified Tenant Passport</span>
              </div>
              <span className="rounded-full bg-zinc-100 dark:bg-white/10 border border-zinc-200/80 dark:border-white/15 px-3 py-0.5 text-xs font-semibold text-zinc-800 dark:text-zinc-100">
                {tier} Tier
              </span>
            </div>

            <div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">Tenant Name</p>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight mt-0.5">
                {profile.name}
              </h1>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-[11px] text-zinc-500 dark:text-zinc-400">
                <span>Passport Progress</span>
                <span>{score} / 50 pts (Gold)</span>
              </div>
              <div className="h-2 rounded-full bg-zinc-200/80 dark:bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-indigo-500 dark:from-emerald-400 dark:to-amber-300"
                  style={{ width: `${Math.max(progressPct, score > 0 ? 8 : 0)}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-4 border-t border-zinc-200/80 dark:border-white/10">
              <div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">Score</p>
                <p className="text-3xl font-extrabold mt-0.5">{score}</p>
              </div>
              <div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">Tier</p>
                <p className="text-3xl font-extrabold mt-0.5">{tier}</p>
              </div>
              <div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">On-Time</p>
                <p className="text-3xl font-extrabold mt-0.5">{onTimeCount}</p>
              </div>
            </div>
          </div>
        </FadeIn>

        {/* Verified History */}
        <FadeIn delay={0.08}>
          <section className="rounded-2xl border border-zinc-200/90 dark:border-white/10 bg-white dark:bg-[#111113] p-6 shadow-xs space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Verified Rental History
            </h2>
            {!eventList.length ? (
              <div className="rounded-xl border border-dashed border-zinc-200 dark:border-white/10 p-6 text-center text-xs text-zinc-500 dark:text-zinc-400">
                No recorded events yet.
              </div>
            ) : (
              <div className="divide-y divide-zinc-100 dark:divide-white/5">
                {eventList.map((e) => {
                  const label =
                    e.reason ||
                    (e.event_type ? e.event_type.replaceAll('_', ' ') : 'Rental payment')

                  return (
                    <div key={e.id} className="py-3.5 flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2.5">
                        <CheckCircle2
                          className={`h-4 w-4 shrink-0 ${
                            e.weight >= 0 ? 'text-emerald-500' : 'text-red-500'
                          }`}
                        />
                        <span className="font-medium text-zinc-800 dark:text-zinc-200">
                          {label}
                        </span>
                      </div>
                      <span
                        className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${
                          e.weight >= 0
                            ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20'
                            : 'bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/20'
                        }`}
                      >
                        {e.weight >= 0 ? `+${e.weight}` : e.weight} pts
                      </span>
                    </div>
                  )
                })}
              </div>
            )}
          </section>
        </FadeIn>
      </main>
    </div>
  )
}
