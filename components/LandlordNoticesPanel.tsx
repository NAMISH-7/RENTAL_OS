'use client'

import { useActionState, useState } from 'react'
import {
  AlertCircle,
  Bell,
  CheckCircle2,
  Clock,
  Megaphone,
  ShieldCheck,
} from 'lucide-react'
import { createNotice, type CreateNoticeState } from '@/app/actions/notices'
import { SubmitButton } from '@/components/SubmitButton'

export type NoticeAckRow = {
  id: string
  notice_id: string
  tenant_id: string
  read_at: string
  acknowledged_at: string | null
}

export type NoticeRow = {
  id: string
  landlord_id: string
  unit_id: string | null
  title: string
  body: string
  category: string
  is_important: boolean
  created_at: string
  notice_acknowledgements?: NoticeAckRow[] | null
}

type UnitRecipient = {
  id: string
  label: string
  tenant_id: string | null
  tenant: { name: string; email: string } | null
}

const CATEGORIES = ['Rule Update', 'Maintenance', 'Policy', 'General'] as const
const initialState: CreateNoticeState = {}

export function LandlordNoticesPanel({
  notices,
  units,
}: {
  notices: NoticeRow[]
  units: UnitRecipient[]
}) {
  const [state, formAction] = useActionState(createNotice, initialState)
  const [expandedId, setExpandedId] = useState<string | null>(notices[0]?.id || null)

  const occupiedUnits = units.filter((u) => u.tenant_id && u.tenant)

  return (
    <div className="space-y-6">
      {/* Publish Notice Card */}
      <section className="rounded-2xl border border-zinc-200/90 dark:border-white/10 bg-white dark:bg-[#111113] p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2">
          <Megaphone className="h-4 w-4 text-indigo-500" />
          <div>
            <h2 className="text-base font-bold text-zinc-950 dark:text-white">
              Publish Notice or Rule Update
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Send property-wide or unit-specific updates with timestamped proof of delivery.
            </p>
          </div>
        </div>

        <form action={formAction} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              name="title"
              required
              placeholder="Notice title (e.g. Water Tank Cleaning Schedule)"
              className="sm:col-span-2 rounded-xl border border-zinc-200/90 dark:border-white/10 bg-zinc-50/60 dark:bg-[#18181B] px-3.5 py-2.5 text-sm text-zinc-900 dark:text-zinc-100 outline-none focus:bg-white dark:focus:bg-[#18181B] focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition"
            />
            <select
              name="category"
              defaultValue="Rule Update"
              className="rounded-xl border border-zinc-200/90 dark:border-white/10 bg-zinc-50/60 dark:bg-[#18181B] px-3.5 py-2.5 text-xs font-medium text-zinc-900 dark:text-zinc-100 outline-none focus:border-indigo-500 transition"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <textarea
            name="body"
            required
            rows={3}
            placeholder="Write the full update, rule change, or policy details..."
            className="w-full rounded-xl border border-zinc-200/90 dark:border-white/10 bg-zinc-50/60 dark:bg-[#18181B] px-3.5 py-2.5 text-sm text-zinc-900 dark:text-zinc-100 outline-none focus:bg-white dark:focus:bg-[#18181B] focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <select
                name="unitId"
                defaultValue="all"
                className="rounded-xl border border-zinc-200/90 dark:border-white/10 bg-white dark:bg-[#18181B] px-3 py-2 text-xs font-medium text-zinc-800 dark:text-zinc-200 outline-none focus:border-indigo-500 transition"
              >
                <option value="all">All Tenants ({occupiedUnits.length})</option>
                {units.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.label} {u.tenant ? `(${u.tenant.name})` : '(Vacant)'}
                  </option>
                ))}
              </select>

              <label className="inline-flex items-center gap-2 text-xs font-medium text-zinc-700 dark:text-zinc-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  name="isImportant"
                  className="h-4 w-4 rounded border-zinc-300 dark:border-white/20 accent-indigo-600"
                />
                <span>Mark as Important</span>
              </label>
            </div>

            <SubmitButton size="sm" pendingText="Publishing...">
              <Bell className="h-3.5 w-3.5" />
              Publish Notice
            </SubmitButton>
          </div>

          {state?.error && (
            <p className="flex items-center gap-1.5 text-xs font-medium text-red-600 dark:text-red-400">
              <AlertCircle className="h-3.5 w-3.5" />
              <span>{state.error}</span>
            </p>
          )}
          {state?.ok && (
            <p className="flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Notice published and delivered to recipients.</span>
            </p>
          )}
        </form>
      </section>

      {/* Delivery & Proof Log */}
      <section className="space-y-3">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
          Published Notices &amp; Proof of Delivery ({notices.length})
        </h3>

        {notices.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-200 dark:border-white/10 bg-white dark:bg-[#111113] p-10 text-center text-xs text-zinc-500 dark:text-zinc-400">
            No notices published yet. Post your first rule update or announcement above.
          </div>
        ) : (
          <div className="space-y-3">
            {notices.map((n) => {
              const targetUnits = n.unit_id
                ? occupiedUnits.filter((u) => u.id === n.unit_id)
                : occupiedUnits
              const acks = n.notice_acknowledgements || []
              const ackCount = targetUnits.filter((u) =>
                acks.some((a) => a.tenant_id === u.tenant_id && a.acknowledged_at)
              ).length
              const isExpanded = expandedId === n.id
              const unitName = n.unit_id
                ? units.find((u) => u.id === n.unit_id)?.label || 'Specific Unit'
                : 'All Tenants'

              return (
                <div
                  key={n.id}
                  className="rounded-2xl border border-zinc-200/90 dark:border-white/10 bg-white dark:bg-[#111113] overflow-hidden shadow-xs"
                >
                  <div className="p-5 space-y-2.5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="text-sm font-bold text-zinc-950 dark:text-white">
                            {n.title}
                          </h4>
                          <span className="rounded-full bg-zinc-100 dark:bg-white/10 border border-zinc-200/80 dark:border-white/10 px-2.5 py-0.5 text-[10px] font-semibold text-zinc-700 dark:text-zinc-300">
                            {n.category}
                          </span>
                          {n.is_important && (
                            <span className="rounded-full bg-red-500/10 border border-red-500/20 px-2.5 py-0.5 text-[10px] font-semibold text-red-600 dark:text-red-400">
                              Important
                            </span>
                          )}
                          <span className="text-[11px] text-zinc-400">· {unitName}</span>
                        </div>
                        <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed whitespace-pre-line">
                          {n.body}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => setExpandedId(isExpanded ? null : n.id)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200/90 dark:border-white/10 bg-zinc-50 dark:bg-[#18181B] px-3 py-1.5 text-xs font-semibold text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/10 cursor-pointer transition shrink-0"
                      >
                        <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
                        <span>
                          Proof Log ({ackCount}/{targetUnits.length})
                        </span>
                      </button>
                    </div>

                    <p className="text-[11px] text-zinc-400">
                      Published {new Date(n.created_at).toLocaleString()}
                    </p>
                  </div>

                  {isExpanded && (
                    <div className="border-t border-zinc-100 dark:border-white/10 bg-zinc-50/70 dark:bg-[#18181B]/60 px-5 py-3.5 space-y-2">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                        Recipient Delivery &amp; Acknowledgement Proof
                      </p>
                      {targetUnits.length === 0 ? (
                        <p className="text-xs text-zinc-500 dark:text-zinc-400">
                          No occupied tenant recipients for this target yet.
                        </p>
                      ) : (
                        <div className="divide-y divide-zinc-200/60 dark:divide-white/5">
                          {targetUnits.map((u) => {
                            const ack = acks.find((a) => a.tenant_id === u.tenant_id)
                            return (
                              <div
                                key={u.id}
                                className="py-2 flex flex-wrap items-center justify-between gap-2 text-xs"
                              >
                                <div>
                                  <span className="font-semibold text-zinc-900 dark:text-white">
                                    {u.tenant?.name}
                                  </span>
                                  <span className="text-zinc-400 ml-1.5">({u.label})</span>
                                </div>
                                {ack?.acknowledged_at ? (
                                  <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-medium">
                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                    <span>
                                      Acknowledged{' '}
                                      {new Date(ack.acknowledged_at).toLocaleString()}
                                    </span>
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1.5 text-amber-700 dark:text-amber-400 font-medium">
                                    <Clock className="h-3.5 w-3.5" />
                                    <span>Unread / Pending</span>
                                  </span>
                                )}
                              </div>
                            )
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
