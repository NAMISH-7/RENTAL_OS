'use client'

import { Bell, CheckCircle2, ShieldCheck } from 'lucide-react'
import { acknowledgeNotice } from '@/app/actions/notices'
import { SubmitButton } from '@/components/SubmitButton'
import type { NoticeRow } from '@/components/LandlordNoticesPanel'

export function TenantNoticesPanel({
  notices,
  currentUserId,
}: {
  notices: NoticeRow[]
  currentUserId: string
}) {
  if (notices.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-zinc-200 dark:border-white/10 bg-white dark:bg-[#111113] p-10 text-center space-y-2">
        <div className="h-10 w-10 rounded-xl bg-zinc-100 dark:bg-white/10 text-zinc-500 flex items-center justify-center mx-auto">
          <Bell className="h-5 w-5" />
        </div>
        <p className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">
          No landlord notices yet
        </p>
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          Building updates, rule changes, and announcements from your landlord will appear here.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {notices.map((n) => {
        const myAck = (n.notice_acknowledgements || []).find(
          (a) => a.tenant_id === currentUserId
        )
        const isAcknowledged = Boolean(myAck?.acknowledged_at)

        return (
          <div
            key={n.id}
            className={`rounded-2xl border p-5 shadow-xs space-y-3 transition ${
              !isAcknowledged
                ? 'border-indigo-500/40 bg-indigo-500/[0.03] dark:bg-indigo-500/[0.07]'
                : 'border-zinc-200/90 dark:border-white/10 bg-white dark:bg-[#111113]'
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  {!isAcknowledged && (
                    <span className="h-2 w-2 rounded-full bg-indigo-500 shrink-0" />
                  )}
                  <h3 className="text-sm font-bold text-zinc-950 dark:text-white">{n.title}</h3>
                  <span className="rounded-full bg-zinc-100 dark:bg-white/10 border border-zinc-200/80 dark:border-white/10 px-2.5 py-0.5 text-[10px] font-semibold text-zinc-700 dark:text-zinc-300">
                    {n.category}
                  </span>
                  {n.is_important && (
                    <span className="rounded-full bg-red-500/10 border border-red-500/20 px-2.5 py-0.5 text-[10px] font-semibold text-red-600 dark:text-red-400">
                      Important
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-zinc-400">
                  Posted {new Date(n.created_at).toLocaleString()}
                </p>
              </div>

              {isAcknowledged && myAck?.acknowledged_at ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 shrink-0">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>
                    Acknowledged {new Date(myAck.acknowledged_at).toLocaleDateString()}
                  </span>
                </span>
              ) : (
                <form action={acknowledgeNotice} className="shrink-0">
                  <input type="hidden" name="noticeId" value={n.id} />
                  <SubmitButton size="sm" pendingText="Recording...">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Acknowledge / Mark as Read
                  </SubmitButton>
                </form>
              )}
            </div>

            <p className="text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed whitespace-pre-line">
              {n.body}
            </p>
          </div>
        )
      })}
    </div>
  )
}
