'use client'

import { motion } from 'framer-motion'
import { CheckCircle2, ShieldCheck, Sparkles, Star } from 'lucide-react'

export function AuthShowcasePanel({ mode }: { mode: 'login' | 'signup' }) {
  return (
    <div className="hidden lg:flex relative flex-col justify-between p-12 bg-gradient-to-br from-zinc-100 via-[#F6F7FB] to-indigo-50/70 dark:from-zinc-950 dark:via-[#0D0D10] dark:to-indigo-950/40 text-zinc-900 dark:text-white overflow-hidden border-l border-zinc-200/80 dark:border-white/10 transition-colors">
      {/* Subtle ambient gradient orbs */}
      <motion.div
        aria-hidden="true"
        animate={{ scale: [1, 1.08, 1], opacity: [0.35, 0.5, 0.35] }}
        transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-indigo-500/15 dark:bg-indigo-600/25 blur-3xl"
      />
      <motion.div
        aria-hidden="true"
        animate={{ scale: [1, 1.1, 1], opacity: [0.25, 0.4, 0.25] }}
        transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
        className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-emerald-500/15 dark:bg-emerald-500/20 blur-3xl"
      />

      <div className="relative z-10 inline-flex items-center gap-2 self-start rounded-full border border-zinc-200/90 dark:border-white/10 bg-white/80 dark:bg-white/5 px-3.5 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-300 shadow-xs">
        <Sparkles className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
        <span>AI-Powered Property Management</span>
      </div>

      <div className="relative z-10 space-y-6 max-w-md">
        <h2 className="text-3xl font-bold tracking-tight leading-snug text-zinc-950 dark:text-white">
          {mode === 'login'
            ? 'Welcome back to your calm, automated rental workspace.'
            : 'Everything landlords and tenants need—in one crisp workspace.'}
        </h2>

        <ul className="space-y-3 text-sm text-zinc-600 dark:text-zinc-300">
          <li className="flex items-center gap-2.5">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>Automated monthly rent ledgers &amp; one-click invite links</span>
          </li>
          <li className="flex items-center gap-2.5">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>Gemini AI maintenance triage, damage diffs &amp; lease scanner</span>
          </li>
          <li className="flex items-center gap-2.5">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>Verified, shareable Tenant Passports built on on-time rent</span>
          </li>
        </ul>
      </div>

      {/* Featured Testimonial Card */}
      <div className="relative z-10 rounded-2xl border border-zinc-200/90 dark:border-white/10 bg-white/90 dark:bg-white/[0.04] backdrop-blur-md p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-0.5 text-amber-500 dark:text-amber-400">
            {Array.from({ length: 5 }).map((_, i) => (
              <Star key={i} className="h-3.5 w-3.5 fill-current" />
            ))}
          </div>
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
            <ShieldCheck className="h-3.5 w-3.5" />
            Verified Customer
          </span>
        </div>
        <p className="text-sm text-zinc-700 dark:text-zinc-200 leading-relaxed">
          &ldquo;Rental OS cut our monthly rent follow-ups and maintenance coordination in half. The AI inspection diff alone paid for itself on our very first move-out.&rdquo;
        </p>
        <div className="flex items-center gap-3 pt-1">
          <div className="h-9 w-9 rounded-full bg-zinc-900 dark:bg-white/10 text-white text-xs font-bold flex items-center justify-center">
            RM
          </div>
          <div>
            <p className="text-xs font-semibold text-zinc-950 dark:text-white">Rohan Mehta</p>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              Property Manager · 14 Units
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
