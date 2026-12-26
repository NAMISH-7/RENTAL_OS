'use client'

import { useState } from 'react'
import { Check, Copy, KeyRound, Lock } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'

export function TenantCodeCard({ tenantCode }: { tenantCode: string | null }) {
  const [copied, setCopied] = useState(false)

  if (!tenantCode) return null

  const handleCopy = async () => {
    await navigator.clipboard.writeText(tenantCode)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="rounded-2xl border border-zinc-200/90 dark:border-white/10 bg-white dark:bg-[#111113] p-4 sm:p-5 shadow-xs flex flex-wrap items-center justify-between gap-4">
      <div className="flex items-start gap-3">
        <div className="h-10 w-10 rounded-xl bg-zinc-100 dark:bg-white/10 text-zinc-800 dark:text-zinc-200 flex items-center justify-center shrink-0">
          <KeyRound className="h-4 w-4" />
        </div>
        <div className="space-y-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-xs font-semibold text-zinc-900 dark:text-white">
              Your Unique Tenant Code
            </p>
            <span className="inline-flex items-center gap-1 rounded-full bg-zinc-100 dark:bg-white/10 px-2 py-0.5 text-[10px] font-medium text-zinc-500 dark:text-zinc-400">
              <Lock className="h-2.5 w-2.5" />
              Private
            </span>
          </div>
          <p className="font-mono text-base font-bold tracking-widest text-zinc-950 dark:text-white">
            {tenantCode}
          </p>
          <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
            Keep this private — share it only with your landlord so they can link you directly to your unit.
          </p>
        </div>
      </div>

      <motion.button
        type="button"
        whileTap={{ scale: 0.97 }}
        onClick={handleCopy}
        className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200/90 dark:border-white/10 bg-zinc-50 dark:bg-[#18181B] hover:bg-zinc-100 dark:hover:bg-white/10 px-3.5 py-2 text-xs font-semibold text-zinc-800 dark:text-zinc-100 cursor-pointer transition"
      >
        <AnimatePresence mode="wait" initial={false}>
          {copied ? (
            <motion.span
              key="copied"
              initial={{ scale: 0.7, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.7, opacity: 0 }}
              className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400"
            >
              <Check className="h-3.5 w-3.5" />
              <span>Code Copied</span>
            </motion.span>
          ) : (
            <motion.span
              key="copy"
              initial={{ scale: 0.7, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.7, opacity: 0 }}
              className="inline-flex items-center gap-1.5"
            >
              <Copy className="h-3.5 w-3.5 opacity-70" />
              <span>Copy Code</span>
            </motion.span>
          )}
        </AnimatePresence>
      </motion.button>
    </div>
  )
}
