'use client'

import { useActionState, useState } from 'react'
import { AlertCircle, CheckCircle2, KeyRound, Link2 } from 'lucide-react'
import { linkTenantByCode, type LinkTenantCodeState } from '@/app/actions/units'
import { CopyLinkButton } from '@/components/CopyLinkButton'
import { SubmitButton } from '@/components/SubmitButton'

const initialState: LinkTenantCodeState = {}

export function LinkTenantCodeForm({
  unitId,
  inviteToken,
}: {
  unitId: string
  inviteToken: string
}) {
  const [mode, setMode] = useState<'link' | 'code'>('link')
  const [state, formAction] = useActionState(linkTenantByCode, initialState)

  return (
    <div className="pt-2 space-y-2.5">
      <div className="inline-flex rounded-xl bg-zinc-100 dark:bg-white/5 border border-zinc-200/80 dark:border-white/10 p-0.5 gap-0.5">
        <button
          type="button"
          onClick={() => setMode('link')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold cursor-pointer transition ${
            mode === 'link'
              ? 'bg-white dark:bg-[#18181B] text-zinc-950 dark:text-white shadow-xs'
              : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
          }`}
        >
          <Link2 className="h-3 w-3" />
          <span>Invite Link</span>
        </button>
        <button
          type="button"
          onClick={() => setMode('code')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold cursor-pointer transition ${
            mode === 'code'
              ? 'bg-white dark:bg-[#18181B] text-zinc-950 dark:text-white shadow-xs'
              : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
          }`}
        >
          <KeyRound className="h-3 w-3" />
          <span>Add via Tenant Code</span>
        </button>
      </div>

      {mode === 'link' ? (
        <div>
          <CopyLinkButton
            path={`/join/${inviteToken}`}
            label="Copy Tenant Invite Link"
            copiedLabel="Invite link copied!"
          />
        </div>
      ) : (
        <form action={formAction} className="space-y-2 max-w-sm">
          <input type="hidden" name="unitId" value={unitId} />
          <div className="flex items-center gap-2">
            <input
              name="code"
              required
              placeholder="TNT-XXXX-XXXX"
              className="flex-1 rounded-xl border border-zinc-200/90 dark:border-white/10 bg-zinc-50/70 dark:bg-[#18181B] px-3 py-1.5 font-mono text-xs uppercase tracking-wider text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 outline-none focus:bg-white dark:focus:bg-[#18181B] focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition"
            />
            <SubmitButton size="sm" pendingText="Linking...">
              Link Tenant
            </SubmitButton>
          </div>

          {state?.error && (
            <p className="flex items-center gap-1.5 text-[11px] font-medium text-red-600 dark:text-red-400">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              <span>{state.error}</span>
            </p>
          )}
          {state?.ok && (
            <p className="flex items-center gap-1.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
              <span>Linked {state.tenantName || 'tenant'} to unit!</span>
            </p>
          )}
        </form>
      )}
    </div>
  )
}
