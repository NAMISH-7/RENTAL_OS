'use client'

import { useState } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  ExternalLink,
  ImagePlus,
  ShieldCheck,
  Sparkles,
  Wallet,
  Wrench,
  X,
} from 'lucide-react'
import { markPaymentPaid } from '@/app/actions/payments'
import { createTicket } from '@/app/actions/maintenance'
import { SubmitButton } from '@/components/SubmitButton'
import { CopyLinkButton } from '@/components/CopyLinkButton'
import { ImageLightbox } from '@/components/ImageLightbox'
import { FadeIn, StaggerContainer, StaggerItem } from '@/components/MotionPrimitives'

export type TenantPayment = {
  id: string
  amount: number
  due_date: string
  paid_at: string | null
}

export type TenantTicket = {
  id: string
  description: string
  category: string
  urgency: string
  ai_advice: string | null
  status: string
  photo_url: string | null
  created_at: string
}

export type TenantUnit = {
  id: string
  label: string
  rent: number
  deposit: number | null
  landlord: { name: string; email: string } | null
  payments: TenantPayment[] | null
  maintenance_tickets: TenantTicket[] | null
}

const QUICK_ISSUES = [
  'Water leaking under the kitchen sink',
  'AC is running but not cooling the room',
  'Power outlet in bedroom stopped working',
  'Front door lock is jammed and hard to turn',
]

export function TenantDashboardClient({
  unit,
  userId,
  score,
  tier,
  today,
}: {
  unit: TenantUnit
  userId: string
  score: number
  tier: string
  today: string
}) {
  const [activeTab, setActiveTab] = useState<'payments' | 'maintenance'>('payments')
  const [paymentFilter, setPaymentFilter] = useState<'all' | 'due' | 'paid'>('all')
  const [description, setDescription] = useState('')
  const [photoPreview, setPhotoPreview] = useState<string | null>(null)
  const [lightbox, setLightbox] = useState<{ src: string; alt: string } | null>(null)

  const payments = [...(unit.payments || [])].sort((a, b) =>
    b.due_date.localeCompare(a.due_date)
  )
  const nextDuePayment = payments.find((p) => !p.paid_at) || null
  const unpaidCount = payments.filter((p) => !p.paid_at).length
  const filteredPayments = payments.filter((p) => {
    if (paymentFilter === 'due') return !p.paid_at
    if (paymentFilter === 'paid') return Boolean(p.paid_at)
    return true
  })

  const tickets = unit.maintenance_tickets || []
  const openTicketsCount = tickets.filter((t) => t.status !== 'resolved').length

  const nextTierTarget = score >= 50 ? 50 : score >= 20 ? 50 : 20
  const nextTierLabel =
    score >= 50
      ? 'Max tier reached'
      : score >= 20
      ? `${50 - score} pts to Gold`
      : `${20 - score} pts to Silver`
  const progressPct = Math.min(100, Math.round((score / nextTierTarget) * 100))

  return (
    <div className="space-y-6">
      {/* Top Row: Residence & Rent Summary + Digital Passport */}
      <StaggerContainer className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <StaggerItem className="md:col-span-3">
          <div className="h-full rounded-2xl border border-zinc-200/90 dark:border-white/10 bg-white dark:bg-[#111113] p-6 shadow-xs flex flex-col justify-between space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1.5">
                <span className="inline-flex items-center rounded-full bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                  Active Residence
                </span>
                <h1 className="text-2xl font-extrabold tracking-tight text-zinc-950 dark:text-white">
                  {unit.label}
                </h1>
                {unit.landlord && (
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    Managed by{' '}
                    <strong className="text-zinc-900 dark:text-zinc-100">
                      {unit.landlord.name}
                    </strong>{' '}
                    ({unit.landlord.email})
                  </p>
                )}
              </div>

              {nextDuePayment ? (
                <div className="rounded-xl border border-amber-500/20 bg-amber-500/10 px-3 py-2 text-right">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                    {nextDuePayment.due_date < today ? 'Rent Overdue' : 'Next Rent Due'}
                  </p>
                  <p className="text-sm font-bold text-zinc-950 dark:text-white">
                    ₹{Number(nextDuePayment.amount).toLocaleString()}
                  </p>
                  <p className="text-[11px] text-zinc-600 dark:text-zinc-400">
                    {nextDuePayment.due_date}
                  </p>
                </div>
              ) : (
                <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-3 py-2 text-right">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                    Rent Status
                  </p>
                  <p className="text-sm font-bold text-emerald-700 dark:text-emerald-300">
                    All Paid
                  </p>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3.5 pt-4 border-t border-zinc-100 dark:border-white/10">
              <div className="rounded-xl bg-zinc-50 dark:bg-[#18181B] p-3.5 border border-zinc-200/70 dark:border-white/5">
                <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                  Monthly Rent
                </p>
                <p className="text-lg font-bold text-zinc-950 dark:text-white mt-0.5">
                  ₹{Number(unit.rent).toLocaleString()}
                </p>
              </div>
              <div className="rounded-xl bg-zinc-50 dark:bg-[#18181B] p-3.5 border border-zinc-200/70 dark:border-white/5">
                <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                  Security Deposit
                </p>
                <p className="text-lg font-bold text-zinc-950 dark:text-white mt-0.5">
                  ₹{Number(unit.deposit || 0).toLocaleString()}
                </p>
              </div>
            </div>
          </div>
        </StaggerItem>

        {/* Interactive Tenant Passport Card */}
        <StaggerItem className="md:col-span-2">
          <div className="h-full rounded-2xl bg-gradient-to-br from-white via-white to-indigo-50/70 dark:from-zinc-950 dark:via-[#111113] dark:to-indigo-950/60 text-zinc-950 dark:text-white p-6 shadow-xs dark:shadow-md border border-zinc-200/90 dark:border-white/10 flex flex-col justify-between space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                <ShieldCheck className="h-4 w-4" />
                <span>Tenant Passport</span>
              </div>
              <span className="rounded-full bg-zinc-100 dark:bg-white/10 border border-zinc-200/80 dark:border-white/15 px-2.5 py-0.5 text-[11px] font-semibold text-zinc-800 dark:text-zinc-100">
                {tier} Tier
              </span>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-baseline justify-between">
                <div>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">Verified Score</p>
                  <p className="text-4xl font-extrabold tracking-tight text-zinc-950 dark:text-white">
                    {score}
                  </p>
                </div>
                <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-300">
                  {nextTierLabel}
                </span>
              </div>
              <div className="h-2 rounded-full bg-zinc-200/80 dark:bg-white/10 overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.max(progressPct, score > 0 ? 8 : 0)}%` }}
                  transition={{ duration: 0.6, ease: 'easeOut' }}
                  className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-indigo-500 dark:from-emerald-400 dark:to-amber-300"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <CopyLinkButton
                path={`/passport/${userId}`}
                label="Copy Link"
                copiedLabel="Copied!"
                className="w-full py-2"
              />
              <Link
                href={`/passport/${userId}`}
                target="_blank"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-zinc-200 px-3 py-2 text-xs font-semibold shadow-xs transition"
              >
                <span>Open</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </StaggerItem>
      </StaggerContainer>

      {/* Animated Tab Switcher */}
      <div className="inline-flex rounded-2xl border border-zinc-200/90 dark:border-white/10 bg-white dark:bg-[#111113] p-1.5 shadow-xs gap-1">
        {(
          [
            { key: 'payments', label: 'Rent Payments', icon: Wallet, count: unpaidCount },
            { key: 'maintenance', label: 'Maintenance', icon: Wrench, count: openTicketsCount },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon
          const active = activeTab === tab.key
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`relative inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer transition-colors ${
                active
                  ? 'text-white dark:text-zinc-950'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="tenantMainTab"
                  transition={{ type: 'spring', bounce: 0.2, duration: 0.4 }}
                  className="absolute inset-0 rounded-xl bg-zinc-900 dark:bg-white shadow-xs"
                />
              )}
              <Icon className="h-3.5 w-3.5 relative z-10" />
              <span className="relative z-10">{tab.label}</span>
              {tab.count > 0 && (
                <span
                  className={`relative z-10 rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none ${
                    active
                      ? 'bg-white/20 dark:bg-zinc-900/15'
                      : 'bg-zinc-200/80 dark:bg-white/10 text-zinc-700 dark:text-zinc-300'
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          )
        })}
      </div>

      {/* RENT PAYMENTS TAB */}
      {activeTab === 'payments' && (
        <FadeIn>
          <section className="rounded-2xl border border-zinc-200/90 dark:border-white/10 bg-white dark:bg-[#111113] p-6 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-zinc-950 dark:text-white">Rent History</h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                  On-time payments earn +10 pts toward your verified Tenant Passport.
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                {(['all', 'due', 'paid'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setPaymentFilter(f)}
                    className={`px-3 py-1 rounded-lg text-xs font-medium capitalize cursor-pointer transition ${
                      paymentFilter === f
                        ? 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-950'
                        : 'bg-zinc-100 dark:bg-white/5 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            {filteredPayments.length === 0 ? (
              <div className="rounded-xl border border-dashed border-zinc-200 dark:border-white/10 bg-zinc-50/50 dark:bg-[#18181B]/40 p-8 text-center text-xs text-zinc-500 dark:text-zinc-400">
                No {paymentFilter === 'all' ? '' : paymentFilter} rent payments found.
              </div>
            ) : (
              <div className="divide-y divide-zinc-100 dark:divide-white/5 rounded-xl border border-zinc-200/80 dark:border-white/10 overflow-hidden">
                {filteredPayments.map((p) => {
                  const late = !p.paid_at && p.due_date < today
                  return (
                    <div
                      key={p.id}
                      className="bg-zinc-50/40 dark:bg-[#18181B]/40 px-4 py-4 flex flex-wrap items-center justify-between gap-4 hover:bg-zinc-50 dark:hover:bg-white/[0.03] transition"
                    >
                      <div className="flex items-center gap-3">
                        {p.paid_at ? (
                          <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0" />
                        ) : late ? (
                          <AlertCircle className="h-5 w-5 text-red-500 shrink-0" />
                        ) : (
                          <Clock className="h-5 w-5 text-amber-500 shrink-0" />
                        )}
                        <div>
                          <p className="text-sm font-bold text-zinc-950 dark:text-white">
                            ₹{Number(p.amount).toLocaleString()}
                          </p>
                          <p className="text-xs text-zinc-500 dark:text-zinc-400">
                            Due {p.due_date}
                          </p>
                        </div>
                      </div>

                      {p.paid_at ? (
                        <span className="text-xs font-semibold px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
                          Paid
                        </span>
                      ) : (
                        <form action={markPaymentPaid}>
                          <input type="hidden" name="paymentId" value={p.id} />
                          <SubmitButton
                            variant={late ? 'danger' : 'primary'}
                            size="sm"
                            pendingText="Recording..."
                          >
                            {late ? 'Pay Now (Overdue)' : 'Mark as Paid'}
                          </SubmitButton>
                        </form>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </section>
        </FadeIn>
      )}

      {/* MAINTENANCE TAB */}
      {activeTab === 'maintenance' && (
        <FadeIn>
          <section className="rounded-2xl border border-zinc-200/90 dark:border-white/10 bg-white dark:bg-[#111113] p-6 shadow-xs space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-zinc-950 dark:text-white">
                  Maintenance Requests
                </h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                  Gemini automatically classifies urgency and suggests immediate steps.
                </p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 px-2.5 py-1 text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
                <Sparkles className="h-3 w-3" />
                AI Triage Active
              </span>
            </div>

            {/* Quick-fill chips */}
            <div className="space-y-1.5">
              <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                Quick examples (click to fill):
              </p>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_ISSUES.map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => setDescription(sample)}
                    className="rounded-full border border-zinc-200/90 dark:border-white/10 bg-zinc-50 dark:bg-[#18181B] hover:border-zinc-300 dark:hover:border-white/20 px-3 py-1 text-[11px] font-medium text-zinc-700 dark:text-zinc-300 cursor-pointer transition"
                  >
                    + {sample}
                  </button>
                ))}
              </div>
            </div>

            <form
              action={async (formData) => {
                await createTicket(formData)
                setDescription('')
                setPhotoPreview(null)
              }}
              className="space-y-3 rounded-xl border border-zinc-200/80 dark:border-white/10 bg-zinc-50/50 dark:bg-[#18181B]/50 p-4"
            >
              <input type="hidden" name="unitId" value={unit.id} />
              <textarea
                name="description"
                required
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the issue (e.g., Water leaking under the kitchen sink)..."
                className="w-full rounded-xl border border-zinc-200/90 dark:border-white/10 bg-white dark:bg-[#111113] px-3.5 py-2.5 text-sm text-zinc-900 dark:text-zinc-100 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition"
              />

              {photoPreview && (
                <div className="relative inline-block">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={photoPreview}
                    alt="Selected issue preview"
                    className="w-36 h-24 object-cover rounded-xl border border-zinc-200 dark:border-white/10"
                  />
                  <button
                    type="button"
                    onClick={() => setPhotoPreview(null)}
                    aria-label="Remove photo"
                    className="absolute -top-1.5 -right-1.5 h-5 w-5 rounded-full bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 flex items-center justify-center cursor-pointer"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="inline-flex items-center gap-2 rounded-lg border border-zinc-200/90 dark:border-white/10 bg-white dark:bg-[#111113] px-3 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-white/10 cursor-pointer transition">
                  <ImagePlus className="h-3.5 w-3.5 text-zinc-500" />
                  <span>{photoPreview ? 'Change Photo' : 'Attach Photo'}</span>
                  <input
                    type="file"
                    name="photo"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0]
                      if (file) setPhotoPreview(URL.createObjectURL(file))
                      else setPhotoPreview(null)
                    }}
                  />
                </label>

                <SubmitButton size="sm" pendingText="Triaging with AI...">
                  <Sparkles className="h-3.5 w-3.5" />
                  Submit &amp; Triage
                </SubmitButton>
              </div>
            </form>

            {/* Ticket Timeline */}
            {tickets.length === 0 ? (
              <div className="rounded-xl border border-dashed border-zinc-200 dark:border-white/10 p-8 text-center text-xs text-zinc-500 dark:text-zinc-400">
                No maintenance requests submitted yet.
              </div>
            ) : (
              <div className="space-y-3 pt-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Request Timeline ({tickets.length})
                </p>
                {tickets.map((t) => (
                  <div
                    key={t.id}
                    className="rounded-xl border border-zinc-200/80 dark:border-white/10 bg-zinc-50/40 dark:bg-[#18181B]/40 p-4 space-y-2.5"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-zinc-950 dark:text-white">
                          {t.category}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full font-semibold uppercase text-[10px] ${
                            t.urgency === 'emergency' || t.urgency === 'high'
                              ? 'bg-red-500/15 text-red-600 dark:text-red-400'
                              : 'bg-zinc-200 dark:bg-white/10 text-zinc-700 dark:text-zinc-300'
                          }`}
                        >
                          {t.urgency}
                        </span>
                      </div>
                      <span
                        className={`font-semibold capitalize px-2.5 py-0.5 rounded-full text-[11px] border ${
                          t.status === 'resolved'
                            ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20'
                            : 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20'
                        }`}
                      >
                        {t.status}
                      </span>
                    </div>

                    <p className="text-sm text-zinc-800 dark:text-zinc-200">{t.description}</p>

                    {t.photo_url && (
                      <button
                        type="button"
                        onClick={() => setLightbox({ src: t.photo_url!, alt: 'Maintenance issue' })}
                        className="group relative block rounded-xl overflow-hidden border border-zinc-200 dark:border-white/10 cursor-pointer"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={t.photo_url}
                          alt="Maintenance issue"
                          className="w-44 h-28 object-cover group-hover:scale-105 transition duration-200"
                        />
                      </button>
                    )}

                    {t.ai_advice && (
                      <div className="flex items-start gap-2 rounded-xl bg-white dark:bg-[#111113] border border-zinc-200/80 dark:border-white/10 p-3 text-xs text-zinc-600 dark:text-zinc-300">
                        <Sparkles className="h-3.5 w-3.5 text-indigo-500 shrink-0 mt-0.5" />
                        <span>{t.ai_advice}</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </FadeIn>
      )}

      <ImageLightbox
        src={lightbox?.src || null}
        alt={lightbox?.alt}
        onClose={() => setLightbox(null)}
      />
    </div>
  )
}
