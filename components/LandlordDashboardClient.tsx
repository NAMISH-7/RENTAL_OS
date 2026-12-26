'use client'

import { useState } from 'react'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Bell,
  Building2,
  Camera,
  CheckCircle2,
  ChevronRight,
  Clock,
  ExternalLink,
  FileSearch,
  FolderLock,
  Home,
  ImagePlus,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  Sparkles,
  Users,
  Wallet,
  Wrench,
  X,
} from 'lucide-react'
import { signOut } from '@/app/actions/auth'
import { createUnit } from '@/app/actions/units'
import { generateNextRent } from '@/app/actions/payments'
import { resolveTicket } from '@/app/actions/maintenance'
import { saveInspection } from '@/app/actions/inspections'
import { analyzeLease } from '@/app/actions/leases'
import type { MessageRecord } from '@/app/actions/messages'
import { BrandLogo } from '@/components/BrandLogo'
import { ThemeToggle } from '@/components/ThemeToggle'
import { SubmitButton } from '@/components/SubmitButton'
import { ImageLightbox } from '@/components/ImageLightbox'
import { StaggerContainer, StaggerItem } from '@/components/MotionPrimitives'
import { LinkTenantCodeForm } from '@/components/LinkTenantCodeForm'
import { DocumentsVaultPanel, type DocumentRow } from '@/components/DocumentsVaultPanel'
import { LandlordNoticesPanel, type NoticeRow } from '@/components/LandlordNoticesPanel'
import { ChatThread } from '@/components/ChatThread'
import { NotificationBell } from '@/components/NotificationBell'
import { buildLandlordNotifications } from '@/lib/notifications'
import { getRentDueInfo } from '@/lib/rent'

export type PaymentRow = {
  id: string
  amount: number
  due_date: string
  paid_at: string | null
}

export type TicketRow = {
  id: string
  description: string
  category: string
  urgency: string
  ai_advice: string | null
  status: string
  photo_url: string | null
}

export type InspectionRow = {
  id: string
  type: string
  notes: string
  ai_report: string | null
  photo_url: string | null
  created_at: string
}

export type LeaseRow = {
  id: string
  ai_summary: string | null
  red_flags: string | null
  created_at: string
}

export type LandlordUnit = {
  id: string
  label: string
  rent: number
  deposit: number | null
  invite_token: string
  tenant_id: string | null
  tenant: { name: string; email: string } | null
  payments: PaymentRow[] | null
  maintenance_tickets: TicketRow[] | null
  inspections: InspectionRow[] | null
  leases: LeaseRow[] | null
}

type NavSection = 'overview' | 'payments' | 'maintenance' | 'notices' | 'messages'
type UnitFilterMode = 'all' | 'occupied' | 'vacant' | 'attention'
type UnitTab = 'rent' | 'documents' | 'maintenance' | 'inspections' | 'lease'

const SAMPLE_LEASE = `This 11-month residential lease begins on the 1st of next month at a monthly rent of ₹25,000, due by the 5th of each month. A refundable security deposit of ₹50,000 is held by the landlord. Either party must provide 30 days written notice before vacating. Landlord reserves the right to enter the premises at any time without prior notice and automatically deduct ₹15,000 for repainting regardless of wall condition.`

function UnitCard({
  unit,
  unitDocuments,
  currentUserId,
  today,
  defaultTab,
  onPreviewImage,
  onOpenChat,
}: {
  unit: LandlordUnit
  unitDocuments: DocumentRow[]
  currentUserId: string
  today: string
  defaultTab: UnitTab
  onPreviewImage: (src: string, alt: string) => void
  onOpenChat: (unitId: string) => void
}) {
  const [tab, setTab] = useState<UnitTab>(defaultTab)
  const [ticketFilter, setTicketFilter] = useState<'all' | 'open' | 'resolved'>('all')
  const [inspectionType, setInspectionType] = useState<'move_in' | 'move_out'>('move_in')
  const [inspectionPreview, setInspectionPreview] = useState<string | null>(null)
  const [leaseText, setLeaseText] = useState('')

  const payments = [...(unit.payments || [])].sort((a, b) =>
    b.due_date.localeCompare(a.due_date)
  )
  const latestPayment = payments[0]
  const unpaidPayment = payments.find((p) => !p.paid_at)
  const dueInfo = unpaidPayment ? getRentDueInfo(unpaidPayment.due_date, today) : null

  const tickets = unit.maintenance_tickets || []
  const openTicketsCount = tickets.filter((t) => t.status !== 'resolved').length
  const filteredTickets = tickets.filter((t) => {
    if (ticketFilter === 'open') return t.status !== 'resolved'
    if (ticketFilter === 'resolved') return t.status === 'resolved'
    return true
  })

  const inspections = unit.inspections || []
  const leases = unit.leases || []

  const tabs: { key: UnitTab; label: string; icon: typeof Wallet; badge?: number }[] = [
    { key: 'rent', label: 'Rent Ledger', icon: Wallet, badge: payments.length || undefined },
    {
      key: 'documents',
      label: 'Documents',
      icon: FolderLock,
      badge: unitDocuments.length || undefined,
    },
    {
      key: 'maintenance',
      label: 'Maintenance',
      icon: Wrench,
      badge: openTicketsCount || undefined,
    },
    {
      key: 'inspections',
      label: 'Inspections',
      icon: Camera,
      badge: inspections.length || undefined,
    },
    { key: 'lease', label: 'Lease AI', icon: FileSearch, badge: leases.length || undefined },
  ]

  return (
    <div className="rounded-2xl border border-zinc-200/90 dark:border-white/10 bg-white dark:bg-[#111113] shadow-xs hover:border-zinc-300 dark:hover:border-white/20 transition-colors overflow-hidden">
      {/* Unit Header */}
      <div className="p-5 sm:p-6 flex flex-wrap justify-between items-start gap-4">
        <div className="space-y-1.5 flex-1 min-w-[260px]">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-bold text-lg tracking-tight text-zinc-950 dark:text-white">
              {unit.label}
            </h3>
            {unit.tenant ? (
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
                Occupied
              </span>
            ) : (
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-zinc-100 dark:bg-white/10 text-zinc-600 dark:text-zinc-300 border border-zinc-200 dark:border-white/10">
                Vacant
              </span>
            )}
            {dueInfo?.isOverdue ? (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-red-500/10 text-red-700 dark:text-red-400 border border-red-500/20">
                Overdue
              </span>
            ) : dueInfo?.isDueSoon ? (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/25">
                <Clock className="h-3 w-3" />
                Due Soon ({dueInfo.daysRemaining === 0 ? 'Today' : `${dueInfo.daysRemaining}d`})
              </span>
            ) : latestPayment?.paid_at ? (
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
                Rent Paid
              </span>
            ) : latestPayment ? (
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-zinc-100 dark:bg-white/10 text-zinc-600 dark:text-zinc-300 border border-zinc-200 dark:border-white/10">
                Rent Pending
              </span>
            ) : null}
          </div>

          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            <strong className="text-zinc-950 dark:text-white">
              ₹{Number(unit.rent).toLocaleString()}
            </strong>
            /mo
            <span className="mx-1.5 text-zinc-300 dark:text-zinc-600">·</span>
            Deposit: ₹{Number(unit.deposit || 0).toLocaleString()}
          </p>

          {unit.tenant ? (
            <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-zinc-500 dark:text-zinc-400">
              <span>
                Tenant:{' '}
                <strong className="text-zinc-900 dark:text-zinc-100">{unit.tenant.name}</strong> (
                {unit.tenant.email})
              </span>
              <Link
                href={`/passport/${unit.tenant_id}`}
                target="_blank"
                className="inline-flex items-center gap-1 rounded-lg border border-zinc-200/90 dark:border-white/10 bg-zinc-50 dark:bg-[#18181B] px-2.5 py-1 font-medium text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/10 transition"
              >
                <span>View Passport</span>
                <ExternalLink className="h-3 w-3" />
              </Link>
              <button
                type="button"
                onClick={() => onOpenChat(unit.id)}
                className="inline-flex items-center gap-1 rounded-lg border border-zinc-200/90 dark:border-white/10 bg-zinc-50 dark:bg-[#18181B] px-2.5 py-1 font-medium text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/10 cursor-pointer transition"
              >
                <MessageSquare className="h-3 w-3" />
                <span>Message</span>
              </button>
            </div>
          ) : (
            <LinkTenantCodeForm unitId={unit.id} inviteToken={unit.invite_token} />
          )}
        </div>
      </div>

      {/* Animated Tab Bar */}
      <div className="px-5 sm:px-6 border-y border-zinc-100 dark:border-white/10 bg-zinc-50/70 dark:bg-[#18181B]/60 flex items-center gap-1 overflow-x-auto">
        {tabs.map((t) => {
          const Icon = t.icon
          const active = tab === t.key
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`relative inline-flex items-center gap-1.5 px-3.5 py-3 text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                active
                  ? 'text-zinc-950 dark:text-white'
                  : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{t.label}</span>
              {t.badge !== undefined && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold leading-none ${
                    t.key === 'maintenance' && openTicketsCount > 0
                      ? 'bg-red-500/15 text-red-600 dark:text-red-400'
                      : active
                      ? 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-950'
                      : 'bg-zinc-200/80 dark:bg-white/10 text-zinc-700 dark:text-zinc-300'
                  }`}
                >
                  {t.badge}
                </span>
              )}
              {active && (
                <motion.span
                  layoutId={`unitTabIndicator-${unit.id}`}
                  transition={{ type: 'spring', bounce: 0.2, duration: 0.35 }}
                  className="absolute bottom-0 inset-x-0 h-0.5 bg-zinc-950 dark:bg-white rounded-full"
                />
              )}
            </button>
          )
        })}
      </div>

      {/* Tab Content */}
      <div className="p-5 sm:p-6">
        {tab === 'rent' && (
          <div className="space-y-3">
            {!unit.tenant ? (
              <div className="rounded-xl border border-dashed border-zinc-200 dark:border-white/10 bg-zinc-50/50 dark:bg-[#18181B]/40 p-6 text-center space-y-1.5">
                <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  No tenant assigned yet
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Share the invite link or enter the tenant&apos;s unique code above—the first rent bill is created automatically.
                </p>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between gap-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    Payment History ({payments.length})
                  </p>
                  <form action={generateNextRent}>
                    <input type="hidden" name="unitId" value={unit.id} />
                    <SubmitButton variant="secondary" size="sm" pendingText="Generating...">
                      <Plus className="h-3.5 w-3.5" />
                      Next Month&apos;s Rent
                    </SubmitButton>
                  </form>
                </div>

                {payments.length === 0 ? (
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    No rent bills recorded yet.
                  </p>
                ) : (
                  <div className="divide-y divide-zinc-100 dark:divide-white/5 rounded-xl border border-zinc-200/80 dark:border-white/10 overflow-hidden">
                    {payments.map((p) => {
                      const info = getRentDueInfo(p.due_date, today)
                      return (
                        <div
                          key={p.id}
                          className="bg-zinc-50/40 dark:bg-[#18181B]/40 px-4 py-3 flex justify-between items-center text-xs hover:bg-zinc-50 dark:hover:bg-white/[0.03] transition"
                        >
                          <div className="space-y-0.5">
                            <p className="font-semibold text-zinc-900 dark:text-zinc-100">
                              ₹{Number(p.amount).toLocaleString()}
                            </p>
                            <p className="text-zinc-500 dark:text-zinc-400">
                              Due {p.due_date}
                              {!p.paid_at && (info.isDueSoon || info.isOverdue) && (
                                <span className="ml-1.5 font-medium">· {info.label}</span>
                              )}
                            </p>
                          </div>
                          <span
                            className={`font-semibold px-2.5 py-1 rounded-full border ${
                              p.paid_at
                                ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20'
                                : info.isOverdue
                                ? 'bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/20'
                                : info.isDueSoon
                                ? 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25'
                                : 'bg-zinc-100 dark:bg-white/10 text-zinc-600 dark:text-zinc-300 border-zinc-200 dark:border-white/10'
                            }`}
                          >
                            {p.paid_at
                              ? 'Paid'
                              : info.isOverdue
                              ? 'Overdue'
                              : info.isDueSoon
                              ? 'Due Soon (<7d)'
                              : 'Pending'}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {tab === 'documents' && (
          <DocumentsVaultPanel
            unitId={unit.id}
            documents={unitDocuments}
            currentUserId={currentUserId}
            isLandlord={true}
          />
        )}

        {tab === 'maintenance' && (
          <div className="space-y-3">
            {tickets.length === 0 ? (
              <div className="rounded-xl border border-dashed border-zinc-200 dark:border-white/10 bg-zinc-50/50 dark:bg-[#18181B]/40 p-6 text-center text-xs text-zinc-500 dark:text-zinc-400">
                No maintenance tickets for this unit. Everything looks great!
              </div>
            ) : (
              <>
                <div className="flex items-center gap-1.5">
                  {(['all', 'open', 'resolved'] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setTicketFilter(f)}
                      className={`px-3 py-1 rounded-lg text-xs font-medium capitalize cursor-pointer transition ${
                        ticketFilter === f
                          ? 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-950'
                          : 'bg-zinc-100 dark:bg-white/5 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200/80 dark:hover:bg-white/10'
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>

                {filteredTickets.length === 0 ? (
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 py-2">
                    No {ticketFilter} tickets.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {filteredTickets.map((t) => (
                      <div
                        key={t.id}
                        className="rounded-xl border border-zinc-200/80 dark:border-white/10 bg-zinc-50/50 dark:bg-[#18181B]/50 p-4 flex flex-wrap justify-between items-start gap-4"
                      >
                        <div className="space-y-2 flex-1 min-w-[220px]">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="font-semibold text-zinc-900 dark:text-white">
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
                            <span
                              className={`text-[11px] font-medium capitalize ${
                                t.status === 'resolved'
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : 'text-amber-600 dark:text-amber-400'
                              }`}
                            >
                              · {t.status}
                            </span>
                          </div>
                          <p className="text-sm text-zinc-800 dark:text-zinc-200">{t.description}</p>
                          {t.photo_url && (
                            <button
                              type="button"
                              onClick={() => onPreviewImage(t.photo_url!, 'Maintenance photo')}
                              className="group relative block rounded-xl overflow-hidden border border-zinc-200 dark:border-white/10 cursor-pointer"
                            >
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={t.photo_url}
                                alt="Maintenance issue"
                                className="w-44 h-28 object-cover group-hover:scale-105 transition duration-200"
                              />
                              <span className="absolute inset-0 bg-black/0 group-hover:bg-black/35 flex items-center justify-center text-[11px] font-medium text-white opacity-0 group-hover:opacity-100 transition">
                                Click to zoom
                              </span>
                            </button>
                          )}
                          {t.ai_advice && (
                            <div className="flex items-start gap-2 rounded-xl bg-white dark:bg-[#111113] border border-zinc-200/80 dark:border-white/10 p-3 text-xs text-zinc-600 dark:text-zinc-300">
                              <Sparkles className="h-3.5 w-3.5 text-indigo-500 shrink-0 mt-0.5" />
                              <span>{t.ai_advice}</span>
                            </div>
                          )}
                        </div>
                        {t.status !== 'resolved' && (
                          <form action={resolveTicket} className="shrink-0">
                            <input type="hidden" name="ticketId" value={t.id} />
                            <SubmitButton variant="success" size="sm" pendingText="Resolving...">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Resolve
                            </SubmitButton>
                          </form>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {tab === 'inspections' && (
          <div className="space-y-4">
            <form
              action={saveInspection}
              className="rounded-xl border border-zinc-200/80 dark:border-white/10 bg-zinc-50/50 dark:bg-[#18181B]/50 p-4 space-y-3"
            >
              <input type="hidden" name="unitId" value={unit.id} />
              <input type="hidden" name="type" value={inspectionType} />

              <div className="inline-flex rounded-xl bg-zinc-200/70 dark:bg-white/10 p-1 gap-1">
                <button
                  type="button"
                  onClick={() => setInspectionType('move_in')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition ${
                    inspectionType === 'move_in'
                      ? 'bg-white dark:bg-[#111113] text-zinc-950 dark:text-white shadow-xs'
                      : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                  }`}
                >
                  Move-In Baseline
                </button>
                <button
                  type="button"
                  onClick={() => setInspectionType('move_out')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition inline-flex items-center gap-1 ${
                    inspectionType === 'move_out'
                      ? 'bg-white dark:bg-[#111113] text-zinc-950 dark:text-white shadow-xs'
                      : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                  }`}
                >
                  <Sparkles className="h-3 w-3 text-indigo-500" />
                  Move-Out (AI Diff)
                </button>
              </div>

              <textarea
                name="notes"
                required
                rows={2}
                placeholder={
                  inspectionType === 'move_in'
                    ? 'Record baseline condition (walls, floors, appliances, fixtures)...'
                    : 'Record move-out condition to compare against move-in baseline...'
                }
                className="w-full rounded-xl border border-zinc-200/90 dark:border-white/10 bg-white dark:bg-[#111113] px-3.5 py-2.5 text-xs text-zinc-900 dark:text-zinc-100 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition"
              />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="inline-flex items-center gap-2 rounded-lg border border-zinc-200/90 dark:border-white/10 bg-white dark:bg-[#111113] px-3 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-white/10 cursor-pointer transition">
                  <ImagePlus className="h-3.5 w-3.5 text-zinc-500" />
                  <span>{inspectionPreview ? 'Change Photo' : 'Attach Room Photo'}</span>
                  <input
                    type="file"
                    name="photo"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0]
                      if (file) setInspectionPreview(URL.createObjectURL(file))
                      else setInspectionPreview(null)
                    }}
                  />
                </label>

                <SubmitButton
                  size="sm"
                  pendingText={inspectionType === 'move_out' ? 'Running AI Diff...' : 'Saving...'}
                >
                  {inspectionType === 'move_out' ? 'Save & Run AI Diff' : 'Save Move-In Inspection'}
                </SubmitButton>
              </div>

              {inspectionPreview && (
                <div className="relative inline-block">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={inspectionPreview}
                    alt="Selected inspection preview"
                    className="w-32 h-20 object-cover rounded-lg border border-zinc-200 dark:border-white/10"
                  />
                  <button
                    type="button"
                    onClick={() => setInspectionPreview(null)}
                    className="absolute -top-1.5 -right-1.5 h-5 w-5 rounded-full bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 flex items-center justify-center cursor-pointer"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              )}
            </form>

            {inspections.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {inspections.map((insp) => (
                  <div
                    key={insp.id}
                    className="rounded-xl border border-zinc-200/90 dark:border-white/10 bg-white dark:bg-[#18181B]/60 p-4 space-y-2 text-xs"
                  >
                    <span className="font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                      {insp.type.replace('_', '-')}
                    </span>
                    <p className="text-zinc-800 dark:text-zinc-200 leading-relaxed">{insp.notes}</p>
                    {insp.photo_url && (
                      <button
                        type="button"
                        onClick={() => onPreviewImage(insp.photo_url!, 'Inspection photo')}
                        className="group relative block rounded-lg overflow-hidden border border-zinc-200 dark:border-white/10 cursor-pointer"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={insp.photo_url}
                          alt="Inspection"
                          className="w-40 h-24 object-cover group-hover:scale-105 transition duration-200"
                        />
                      </button>
                    )}
                    {insp.ai_report && (
                      <div className="text-zinc-700 dark:text-zinc-300 bg-zinc-50 dark:bg-[#111113] border border-zinc-200/80 dark:border-white/10 p-3 rounded-lg whitespace-pre-line leading-relaxed">
                        {insp.ai_report}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'lease' && (
          <div className="space-y-4">
            <form
              action={analyzeLease}
              className="rounded-xl border border-zinc-200/80 dark:border-white/10 bg-zinc-50/50 dark:bg-[#18181B]/50 p-4 space-y-3"
            >
              <input type="hidden" name="unitId" value={unit.id} />
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Paste lease clauses to scan
                </p>
                <button
                  type="button"
                  onClick={() => setLeaseText(SAMPLE_LEASE)}
                  className="text-[11px] font-medium text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                >
                  Insert sample lease
                </button>
              </div>
              <textarea
                name="rawText"
                required
                rows={4}
                value={leaseText}
                onChange={(e) => setLeaseText(e.target.value)}
                placeholder="Paste lease clauses or full agreement text..."
                className="w-full rounded-xl border border-zinc-200/90 dark:border-white/10 bg-white dark:bg-[#111113] px-3.5 py-2.5 text-xs text-zinc-900 dark:text-zinc-100 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition"
              />
              <div className="flex justify-end">
                <SubmitButton size="sm" pendingText="Scanning Lease...">
                  <Sparkles className="h-3.5 w-3.5" />
                  Analyze Lease
                </SubmitButton>
              </div>
            </form>

            {leases.length > 0 && (
              <div className="space-y-2.5">
                {leases.map((l) => (
                  <div
                    key={l.id}
                    className="rounded-xl border border-zinc-200/90 dark:border-white/10 bg-white dark:bg-[#18181B]/60 p-4 space-y-2.5 text-xs"
                  >
                    <p className="text-zinc-800 dark:text-zinc-200 leading-relaxed">
                      <strong className="text-zinc-950 dark:text-white">Summary:</strong>{' '}
                      {l.ai_summary}
                    </p>
                    <p className="text-red-800 dark:text-red-300 bg-red-50/80 dark:bg-red-500/10 border border-red-200/70 dark:border-red-500/20 p-3 rounded-lg leading-relaxed">
                      <strong>Red Flags:</strong> {l.red_flags}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export function LandlordDashboardClient({
  currentUserId,
  units,
  documents,
  notices,
  messages,
  readNotificationKeys,
  today,
  userName,
}: {
  currentUserId: string
  units: LandlordUnit[]
  documents: DocumentRow[]
  notices: NoticeRow[]
  messages: MessageRecord[]
  readNotificationKeys: string[]
  today: string
  userName: string
}) {
  const occupiedUnits = units.filter((u) => u.tenant_id && u.tenant)

  const [section, setSection] = useState<NavSection>('overview')
  const [selectedChatUnitId, setSelectedChatUnitId] = useState<string>(
    occupiedUnits[0]?.id || ''
  )
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [unitFilter, setUnitFilter] = useState<UnitFilterMode>('all')
  const [paymentFilter, setPaymentFilter] = useState<'all' | 'paid' | 'pending' | 'overdue'>('all')
  const [globalTicketFilter, setGlobalTicketFilter] = useState<'all' | 'open' | 'resolved'>('open')
  const [search, setSearch] = useState('')
  const [showAddModal, setShowAddModal] = useState(false)
  const [lightbox, setLightbox] = useState<{ src: string; alt: string } | null>(null)

  const occupiedCount = occupiedUnits.length
  const vacantCount = units.length - occupiedCount
  const totalMonthlyRent = units.reduce((sum, u) => sum + Number(u.rent || 0), 0)

  const allPayments = units.flatMap((u) =>
    (u.payments || []).map((p) => ({
      ...p,
      unitId: u.id,
      unitLabel: u.label,
      tenantName: u.tenant?.name || 'Unassigned',
    }))
  )
  allPayments.sort((a, b) => b.due_date.localeCompare(a.due_date))

  const allTickets = units.flatMap((u) =>
    (u.maintenance_tickets || []).map((t) => ({
      ...t,
      unitLabel: u.label,
      tenantName: u.tenant?.name || 'Tenant',
    }))
  )
  const openTicketsCount = allTickets.filter((t) => t.status !== 'resolved').length
  const overduePaymentsCount = allPayments.filter((p) => !p.paid_at && p.due_date < today).length
  const unreadMessagesCount = messages.filter(
    (m) => m.receiver_id === currentUserId && !m.read_at
  ).length

  const notifications = buildLandlordNotifications({
    currentUserId,
    units,
    documents,
    notices,
    messages,
    readKeys: readNotificationKeys,
    today,
  })

  const filteredUnits = units.filter((u) => {
    if (unitFilter === 'occupied' && !u.tenant) return false
    if (unitFilter === 'vacant' && u.tenant) return false
    if (unitFilter === 'attention') {
      const hasOpen = (u.maintenance_tickets?.filter((t) => t.status !== 'resolved').length || 0) > 0
      const hasLateOrSoon = (u.payments || []).some((p) => {
        if (p.paid_at) return false
        const info = getRentDueInfo(p.due_date, today)
        return info.isOverdue || info.isDueSoon
      })
      if (!hasOpen && !hasLateOrSoon) return false
    }
    if (search.trim()) {
      const q = search.toLowerCase()
      const matchLabel = u.label.toLowerCase().includes(q)
      const matchTenant =
        u.tenant?.name.toLowerCase().includes(q) || u.tenant?.email.toLowerCase().includes(q)
      if (!matchLabel && !matchTenant) return false
    }
    return true
  })

  const filteredGlobalPayments = allPayments.filter((p) => {
    const overdue = !p.paid_at && p.due_date < today
    if (paymentFilter === 'paid') return Boolean(p.paid_at)
    if (paymentFilter === 'overdue') return overdue
    if (paymentFilter === 'pending') return !p.paid_at && !overdue
    return true
  })

  const filteredGlobalTickets = allTickets.filter((t) => {
    if (globalTicketFilter === 'open') return t.status !== 'resolved'
    if (globalTicketFilter === 'resolved') return t.status === 'resolved'
    return true
  })

  const activeChatUnit =
    occupiedUnits.find((u) => u.id === selectedChatUnitId) || occupiedUnits[0] || null

  const navItems: { key: NavSection; label: string; icon: typeof LayoutDashboard; badge?: number }[] = [
    { key: 'overview', label: 'Portfolio & Units', icon: LayoutDashboard, badge: units.length },
    {
      key: 'payments',
      label: 'Rent & Payments',
      icon: Wallet,
      badge: overduePaymentsCount || undefined,
    },
    {
      key: 'maintenance',
      label: 'Maintenance Triage',
      icon: Wrench,
      badge: openTicketsCount || undefined,
    },
    {
      key: 'notices',
      label: 'Notices & Rules',
      icon: Bell,
      badge: notices.length || undefined,
    },
    {
      key: 'messages',
      label: 'Messages',
      icon: MessageSquare,
      badge: unreadMessagesCount || undefined,
    },
  ]

  const breadcrumbLabel =
    section === 'overview'
      ? 'Portfolio & Units'
      : section === 'payments'
      ? 'Rent & Payments'
      : section === 'maintenance'
      ? 'Maintenance Triage'
      : section === 'notices'
      ? 'Notices & Proof of Delivery'
      : 'Messages'

  const renderSidebarNav = (isMobile = false) => (
    <div className="flex flex-col h-full justify-between p-3">
      <div className="space-y-6">
        <div className="flex items-center justify-between px-2 pt-1">
          {(!sidebarCollapsed || isMobile) && <BrandLogo size="sm" />}
          {!isMobile && (
            <button
              type="button"
              onClick={() => setSidebarCollapsed((c) => !c)}
              aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="h-8 w-8 rounded-lg text-zinc-500 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-white/10 flex items-center justify-center cursor-pointer transition"
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="h-4 w-4" />
              ) : (
                <PanelLeftClose className="h-4 w-4" />
              )}
            </button>
          )}
          {isMobile && (
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="h-8 w-8 rounded-lg text-zinc-500 hover:bg-zinc-100 dark:hover:bg-white/10 flex items-center justify-center cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon
            const active = section === item.key
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  setSection(item.key)
                  if (isMobile) setMobileMenuOpen(false)
                }}
                className={`w-full flex items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 text-xs font-semibold cursor-pointer transition-colors ${
                  active
                    ? 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 shadow-xs'
                    : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-white/5 hover:text-zinc-950 dark:hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon className="h-4 w-4 shrink-0" />
                  {(!sidebarCollapsed || isMobile) && (
                    <span className="truncate">{item.label}</span>
                  )}
                </span>
                {(!sidebarCollapsed || isMobile) && item.badge !== undefined && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none ${
                      item.key === 'messages' && unreadMessagesCount > 0 && !active
                        ? 'bg-indigo-600 text-white'
                        : active
                        ? 'bg-white/20 dark:bg-zinc-900/15 text-white dark:text-zinc-950'
                        : 'bg-zinc-200/80 dark:bg-white/10 text-zinc-700 dark:text-zinc-300'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            )
          })}
        </nav>
      </div>

      <div className="space-y-2 border-t border-zinc-200/80 dark:border-white/10 pt-3">
        <button
          type="button"
          onClick={() => {
            setShowAddModal(true)
            if (isMobile) setMobileMenuOpen(false)
          }}
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white px-3 py-2.5 text-xs font-semibold cursor-pointer shadow-xs transition"
        >
          <Plus className="h-4 w-4 shrink-0" />
          {(!sidebarCollapsed || isMobile) && <span>Create Unit</span>}
        </button>

        <form action={signOut}>
          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-200/90 dark:border-white/10 bg-white dark:bg-[#18181B] px-3 py-2 text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-50 dark:hover:bg-white/10 cursor-pointer transition"
          >
            <LogOut className="h-3.5 w-3.5 shrink-0" />
            {(!sidebarCollapsed || isMobile) && <span>Sign out</span>}
          </button>
        </form>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen flex bg-[#FAFAFA] dark:bg-[#09090B] text-zinc-900 dark:text-zinc-100">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 sticky top-0 h-screen border-r border-zinc-200/80 dark:border-white/10 bg-white dark:bg-[#111113] transition-all duration-200 ${
          sidebarCollapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        {renderSidebarNav(false)}
      </aside>

      {/* Mobile Drawer Sidebar */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs lg:hidden"
          >
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: 'spring', damping: 28, stiffness: 300 }}
              onClick={(e) => e.stopPropagation()}
              className="w-64 h-full bg-white dark:bg-[#111113] border-r border-zinc-200/80 dark:border-white/10"
            >
              {renderSidebarNav(true)}
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Header */}
        <header className="sticky top-0 z-20 h-16 border-b border-zinc-200/80 dark:border-white/10 bg-[#FAFAFA]/85 dark:bg-[#09090B]/85 backdrop-blur-xl px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden h-9 w-9 rounded-xl border border-zinc-200/90 dark:border-white/10 bg-white dark:bg-[#111113] flex items-center justify-center cursor-pointer"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-500 dark:text-zinc-400 truncate">
              <span>Landlord</span>
              <ChevronRight className="h-3.5 w-3.5 shrink-0" />
              <span className="font-semibold text-zinc-950 dark:text-white truncate">
                {breadcrumbLabel}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <NotificationBell
              userId={currentUserId}
              items={notifications}
              onNavigate={(target) => {
                if (target.kind !== 'landlord') return
                setSection(target.section)
                if (target.section === 'messages' && target.unitId) {
                  setSelectedChatUnitId(target.unitId)
                }
                if (target.section === 'overview' && target.unitId) {
                  setUnitFilter('all')
                  setSearch('')
                }
              }}
            />
            <ThemeToggle />
            <div className="hidden sm:flex items-center gap-2 rounded-xl border border-zinc-200/90 dark:border-white/10 bg-white dark:bg-[#111113] px-3 py-1.5 text-xs">
              <div className="h-5 w-5 rounded-full bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 text-[10px] font-bold flex items-center justify-center">
                {userName ? userName[0].toUpperCase() : 'L'}
              </div>
              <span className="font-medium text-zinc-800 dark:text-zinc-200 max-w-[120px] truncate">
                {userName || 'Landlord'}
              </span>
            </div>
          </div>
        </header>

        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-8 py-8 space-y-8">
          {/* KPI Row */}
          <StaggerContainer className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <StaggerItem>
              <motion.button
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.99 }}
                onClick={() => {
                  setSection('overview')
                  setUnitFilter('all')
                }}
                className="w-full text-left rounded-2xl border border-zinc-200/90 dark:border-white/10 bg-white dark:bg-[#111113] p-5 shadow-xs hover:border-zinc-300 dark:hover:border-white/20 cursor-pointer transition-colors"
              >
                <div className="flex items-center justify-between text-zinc-500 dark:text-zinc-400 mb-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider">
                    Total Units
                  </span>
                  <Building2 className="h-4 w-4" />
                </div>
                <p className="text-2xl font-extrabold tracking-tight text-zinc-950 dark:text-white">
                  {units.length}
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                  {occupiedCount} occupied · {vacantCount} vacant
                </p>
              </motion.button>
            </StaggerItem>

            <StaggerItem>
              <motion.button
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.99 }}
                onClick={() => {
                  setSection('overview')
                  setUnitFilter('occupied')
                }}
                className="w-full text-left rounded-2xl border border-zinc-200/90 dark:border-white/10 bg-white dark:bg-[#111113] p-5 shadow-xs hover:border-zinc-300 dark:hover:border-white/20 cursor-pointer transition-colors"
              >
                <div className="flex items-center justify-between text-zinc-500 dark:text-zinc-400 mb-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider">
                    Occupancy
                  </span>
                  <Users className="h-4 w-4 text-emerald-500" />
                </div>
                <p className="text-2xl font-extrabold tracking-tight text-zinc-950 dark:text-white">
                  {units.length ? Math.round((occupiedCount / units.length) * 100) : 0}%
                </p>
                <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium mt-1">
                  {occupiedCount} active leases
                </p>
              </motion.button>
            </StaggerItem>

            <StaggerItem>
              <motion.button
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.99 }}
                onClick={() => setSection('payments')}
                className="w-full text-left rounded-2xl border border-zinc-200/90 dark:border-white/10 bg-white dark:bg-[#111113] p-5 shadow-xs hover:border-zinc-300 dark:hover:border-white/20 cursor-pointer transition-colors"
              >
                <div className="flex items-center justify-between text-zinc-500 dark:text-zinc-400 mb-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider">
                    Monthly Rent Roll
                  </span>
                  <Wallet className="h-4 w-4 text-indigo-500" />
                </div>
                <p className="text-2xl font-extrabold tracking-tight text-zinc-950 dark:text-white">
                  ₹{totalMonthlyRent.toLocaleString()}
                </p>
                <p
                  className={`text-xs font-medium mt-1 ${
                    overduePaymentsCount > 0
                      ? 'text-red-600 dark:text-red-400'
                      : 'text-zinc-500 dark:text-zinc-400'
                  }`}
                >
                  {overduePaymentsCount > 0
                    ? `${overduePaymentsCount} overdue payment${overduePaymentsCount > 1 ? 's' : ''}`
                    : 'All rent on schedule'}
                </p>
              </motion.button>
            </StaggerItem>

            <StaggerItem>
              <motion.button
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.99 }}
                onClick={() => setSection('maintenance')}
                className="w-full text-left rounded-2xl border border-zinc-200/90 dark:border-white/10 bg-white dark:bg-[#111113] p-5 shadow-xs hover:border-zinc-300 dark:hover:border-white/20 cursor-pointer transition-colors"
              >
                <div className="flex items-center justify-between text-zinc-500 dark:text-zinc-400 mb-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider">
                    Active Tickets
                  </span>
                  <Wrench className="h-4 w-4 text-amber-500" />
                </div>
                <p className="text-2xl font-extrabold tracking-tight text-zinc-950 dark:text-white">
                  {openTicketsCount}
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                  {openTicketsCount === 0 ? 'Zero open issues' : 'AI triage ready'}
                </p>
              </motion.button>
            </StaggerItem>
          </StaggerContainer>

          {/* SECTION 1: PORTFOLIO & UNITS */}
          {section === 'overview' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="relative flex-1 min-w-[220px] max-w-sm">
                  <Search className="h-4 w-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search units or tenants..."
                    className="w-full rounded-xl border border-zinc-200/90 dark:border-white/10 bg-white dark:bg-[#111113] pl-10 pr-3.5 py-2 text-xs text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 outline-none focus:border-indigo-500 transition"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { key: 'all', label: `All (${units.length})` },
                      { key: 'occupied', label: `Occupied (${occupiedCount})` },
                      { key: 'vacant', label: `Vacant (${vacantCount})` },
                      { key: 'attention', label: 'Needs Attention' },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.key}
                      type="button"
                      onClick={() => setUnitFilter(f.key)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-medium cursor-pointer transition ${
                        unitFilter === f.key
                          ? 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 shadow-xs'
                          : 'bg-white dark:bg-[#111113] border border-zinc-200/90 dark:border-white/10 text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setShowAddModal(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 px-3.5 py-1.5 text-xs font-semibold hover:bg-zinc-800 dark:hover:bg-zinc-200 cursor-pointer shadow-xs transition"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>New Unit</span>
                  </button>
                </div>
              </div>

              {units.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-zinc-300 dark:border-white/15 bg-white dark:bg-[#111113] p-14 text-center space-y-4">
                  <div className="h-12 w-12 rounded-2xl bg-zinc-100 dark:bg-white/10 text-zinc-600 dark:text-zinc-300 flex items-center justify-center mx-auto">
                    <Home className="h-6 w-6" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-base font-bold text-zinc-950 dark:text-white">
                      No units in your portfolio yet
                    </p>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 max-w-sm mx-auto">
                      Add your first rental unit to generate a tenant invite link or link via unique tenant code.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowAddModal(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 px-4 py-2.5 text-xs font-semibold hover:bg-zinc-800 dark:hover:bg-zinc-200 cursor-pointer transition"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Create Your First Unit</span>
                  </button>
                </div>
              ) : filteredUnits.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-zinc-200 dark:border-white/10 bg-white dark:bg-[#111113] p-10 text-center space-y-2">
                  <p className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">
                    No units match your current filter.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setUnitFilter('all')
                      setSearch('')
                    }}
                    className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                  >
                    Reset filters
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredUnits.map((unit) => (
                    <UnitCard
                      key={`${unit.id}-${unitFilter}`}
                      unit={unit}
                      unitDocuments={documents.filter((d) => d.unit_id === unit.id)}
                      currentUserId={currentUserId}
                      today={today}
                      defaultTab={unitFilter === 'attention' ? 'maintenance' : 'rent'}
                      onPreviewImage={(src, alt) => setLightbox({ src, alt })}
                      onOpenChat={(uId) => {
                        setSelectedChatUnitId(uId)
                        setSection('messages')
                      }}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* SECTION 2: GLOBAL RENT & PAYMENTS */}
          {section === 'payments' && (
            <div className="rounded-2xl border border-zinc-200/90 dark:border-white/10 bg-white dark:bg-[#111113] p-6 shadow-xs space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-zinc-950 dark:text-white">
                    Rent &amp; Payments Ledger
                  </h2>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                    Filter all portfolio rent entries by status.
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  {(['all', 'paid', 'pending', 'overdue'] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setPaymentFilter(f)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-medium capitalize cursor-pointer transition ${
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

              {filteredGlobalPayments.length === 0 ? (
                <div className="rounded-xl border border-dashed border-zinc-200 dark:border-white/10 p-10 text-center text-xs text-zinc-500 dark:text-zinc-400">
                  No {paymentFilter === 'all' ? '' : paymentFilter} rent records found.
                </div>
              ) : (
                <div className="divide-y divide-zinc-100 dark:divide-white/5 rounded-xl border border-zinc-200/80 dark:border-white/10 overflow-hidden">
                  {filteredGlobalPayments.map((p) => {
                    const info = getRentDueInfo(p.due_date, today)
                    return (
                      <div
                        key={p.id}
                        className="px-4 py-3.5 flex flex-wrap items-center justify-between gap-4 text-xs hover:bg-zinc-50/70 dark:hover:bg-white/[0.02] transition"
                      >
                        <div className="space-y-0.5">
                          <p className="font-semibold text-zinc-950 dark:text-white">
                            {p.unitLabel} · {p.tenantName}
                          </p>
                          <p className="text-zinc-500 dark:text-zinc-400">
                            Due {p.due_date} · ₹{Number(p.amount).toLocaleString()}
                            {!p.paid_at && (info.isDueSoon || info.isOverdue) && (
                              <span className="ml-1.5 font-medium">· {info.label}</span>
                            )}
                          </p>
                        </div>
                        <span
                          className={`font-semibold px-2.5 py-1 rounded-full border ${
                            p.paid_at
                              ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20'
                              : info.isOverdue
                              ? 'bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/20'
                              : info.isDueSoon
                              ? 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25'
                              : 'bg-zinc-100 dark:bg-white/10 text-zinc-600 dark:text-zinc-300 border-zinc-200 dark:border-white/10'
                          }`}
                        >
                          {p.paid_at
                            ? 'Paid'
                            : info.isOverdue
                            ? 'Overdue'
                            : info.isDueSoon
                            ? 'Due Soon (<7d)'
                            : 'Pending'}
                        </span>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )}

          {/* SECTION 3: GLOBAL MAINTENANCE TRIAGE */}
          {section === 'maintenance' && (
            <div className="rounded-2xl border border-zinc-200/90 dark:border-white/10 bg-white dark:bg-[#111113] p-6 shadow-xs space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-zinc-950 dark:text-white">
                    Maintenance Triage Queue
                  </h2>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                    AI-prioritized tenant requests across all units.
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  {(['open', 'resolved', 'all'] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setGlobalTicketFilter(f)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-medium capitalize cursor-pointer transition ${
                        globalTicketFilter === f
                          ? 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-950'
                          : 'bg-zinc-100 dark:bg-white/5 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>

              {filteredGlobalTickets.length === 0 ? (
                <div className="rounded-xl border border-dashed border-zinc-200 dark:border-white/10 p-10 text-center text-xs text-zinc-500 dark:text-zinc-400">
                  No {globalTicketFilter === 'all' ? '' : globalTicketFilter} maintenance tickets.
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredGlobalTickets.map((t) => (
                    <div
                      key={t.id}
                      className="rounded-xl border border-zinc-200/80 dark:border-white/10 bg-zinc-50/50 dark:bg-[#18181B]/50 p-4 flex flex-wrap justify-between items-start gap-4"
                    >
                      <div className="space-y-2 flex-1 min-w-[220px]">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-bold text-zinc-950 dark:text-white">
                            {t.unitLabel}
                          </span>
                          <span className="text-zinc-400">·</span>
                          <span className="font-semibold text-zinc-700 dark:text-zinc-300">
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
                        <p className="text-sm text-zinc-800 dark:text-zinc-200">{t.description}</p>
                        {t.photo_url && (
                          <button
                            type="button"
                            onClick={() => setLightbox({ src: t.photo_url!, alt: 'Maintenance' })}
                            className="block rounded-xl overflow-hidden border border-zinc-200 dark:border-white/10 cursor-pointer"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={t.photo_url}
                              alt="Maintenance"
                              className="w-40 h-24 object-cover hover:scale-105 transition"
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
                      {t.status !== 'resolved' && (
                        <form action={resolveTicket}>
                          <input type="hidden" name="ticketId" value={t.id} />
                          <SubmitButton variant="success" size="sm" pendingText="Resolving...">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Resolve
                          </SubmitButton>
                        </form>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* SECTION 4: NOTICES & PROOF OF DELIVERY */}
          {section === 'notices' && (
            <LandlordNoticesPanel notices={notices} units={units} />
          )}

          {/* SECTION 5: SPLIT-PANE REALTIME MESSAGES INBOX */}
          {section === 'messages' && (
            <div className="space-y-4">
              {occupiedUnits.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-zinc-200 dark:border-white/10 bg-white dark:bg-[#111113] p-12 text-center space-y-2">
                  <MessageSquare className="h-6 w-6 text-zinc-400 mx-auto" />
                  <p className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">
                    No active tenant conversations yet
                  </p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    Once a tenant joins a unit via invite link or tenant code, you can message them directly here.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                  {/* Left Conversation List */}
                  <div className="lg:col-span-4 rounded-2xl border border-zinc-200/90 dark:border-white/10 bg-white dark:bg-[#111113] overflow-hidden shadow-xs">
                    <div className="px-4 py-3 border-b border-zinc-100 dark:border-white/10 bg-zinc-50/70 dark:bg-[#18181B]/60">
                      <p className="text-xs font-bold text-zinc-900 dark:text-white">
                        Tenants ({occupiedUnits.length})
                      </p>
                    </div>
                    <div className="divide-y divide-zinc-100 dark:divide-white/5">
                      {occupiedUnits.map((u) => {
                        const unitMsgs = messages.filter((m) => m.unit_id === u.id)
                        const lastMsg = unitMsgs[unitMsgs.length - 1]
                        const unread = unitMsgs.filter(
                          (m) => m.receiver_id === currentUserId && !m.read_at
                        ).length
                        const isSelected = activeChatUnit?.id === u.id

                        return (
                          <button
                            key={u.id}
                            type="button"
                            onClick={() => setSelectedChatUnitId(u.id)}
                            className={`w-full text-left px-4 py-3.5 cursor-pointer transition-colors ${
                              isSelected
                                ? 'bg-zinc-100/90 dark:bg-white/10'
                                : 'hover:bg-zinc-50 dark:hover:bg-white/[0.03]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-xs font-bold text-zinc-950 dark:text-white truncate">
                                {u.tenant?.name}
                              </p>
                              {unread > 0 && (
                                <span className="rounded-full bg-indigo-600 text-white px-1.5 py-0.5 text-[10px] font-bold leading-none">
                                  {unread}
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                              {u.label}
                            </p>
                            <p className="text-[11px] text-zinc-400 truncate mt-1">
                              {lastMsg ? lastMsg.content : 'No messages yet'}
                            </p>
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  {/* Right Live Chat Thread */}
                  <div className="lg:col-span-8">
                    {activeChatUnit && (
                      <ChatThread
                        key={activeChatUnit.id}
                        unitId={activeChatUnit.id}
                        currentUserId={currentUserId}
                        peerName={activeChatUnit.tenant?.name || 'Tenant'}
                        peerSubtext={`${activeChatUnit.label} · ${activeChatUnit.tenant?.email || ''}`}
                        initialMessages={messages.filter(
                          (m) => m.unit_id === activeChatUnit.id
                        )}
                      />
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {/* Animated Create Unit Modal */}
      <AnimatePresence>
        {showAddModal && (
          <motion.div
            role="dialog"
            aria-modal="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowAddModal(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 8 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 8 }}
              transition={{ duration: 0.18 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-2xl border border-zinc-200/90 dark:border-white/10 bg-white dark:bg-[#111113] p-6 shadow-2xl space-y-5"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-zinc-950 dark:text-white">
                    Create Rental Unit
                  </h2>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                    A unique tenant invite link will be generated automatically.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="h-8 w-8 rounded-lg text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-white/10 flex items-center justify-center cursor-pointer transition"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form
                action={async (formData) => {
                  await createUnit(formData)
                  setShowAddModal(false)
                }}
                className="space-y-4"
              >
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                    Unit Name / Label
                  </label>
                  <input
                    name="label"
                    placeholder="e.g. Flat 2B, Maple Residency"
                    required
                    className="w-full rounded-xl border border-zinc-200/90 dark:border-white/10 bg-zinc-50/60 dark:bg-[#18181B] px-3.5 py-2.5 text-sm text-zinc-900 dark:text-zinc-100 outline-none focus:bg-white dark:focus:bg-[#18181B] focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                      Monthly Rent (₹)
                    </label>
                    <input
                      name="rent"
                      type="number"
                      min="1"
                      placeholder="25000"
                      required
                      className="w-full rounded-xl border border-zinc-200/90 dark:border-white/10 bg-zinc-50/60 dark:bg-[#18181B] px-3.5 py-2.5 text-sm text-zinc-900 dark:text-zinc-100 outline-none focus:bg-white dark:focus:bg-[#18181B] focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                      Security Deposit (₹)
                    </label>
                    <input
                      name="deposit"
                      type="number"
                      min="0"
                      placeholder="50000"
                      className="w-full rounded-xl border border-zinc-200/90 dark:border-white/10 bg-zinc-50/60 dark:bg-[#18181B] px-3.5 py-2.5 text-sm text-zinc-900 dark:text-zinc-100 outline-none focus:bg-white dark:focus:bg-[#18181B] focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="rounded-xl border border-zinc-200/90 dark:border-white/10 bg-white dark:bg-[#18181B] px-4 py-2.5 text-sm font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-white/10 cursor-pointer transition"
                  >
                    Cancel
                  </button>
                  <SubmitButton pendingText="Creating...">Create Unit</SubmitButton>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <ImageLightbox
        src={lightbox?.src || null}
        alt={lightbox?.alt}
        onClose={() => setLightbox(null)}
      />
    </div>
  )
}
