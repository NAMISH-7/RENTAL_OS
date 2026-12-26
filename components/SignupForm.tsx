'use client'

import { useActionState, useState } from 'react'
import { AlertCircle, Building2, Eye, EyeOff, KeyRound, Lock, Mail, User } from 'lucide-react'
import { motion } from 'framer-motion'
import { signUp, type AuthState } from '@/app/actions/auth'
import { SubmitButton } from '@/components/SubmitButton'

const initialState: AuthState = {}

export function SignupForm({ next = '' }: { next?: string }) {
  const [state, formAction] = useActionState(signUp, initialState)
  const [role, setRole] = useState<'landlord' | 'tenant'>(
    next.startsWith('/join/') ? 'tenant' : 'landlord'
  )
  const [showPassword, setShowPassword] = useState(false)

  return (
    <motion.form
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      action={formAction}
      className="rounded-2xl border border-zinc-200/90 dark:border-white/10 bg-white dark:bg-[#111113] p-6 sm:p-7 shadow-sm space-y-4"
    >
      {next && <input type="hidden" name="next" value={next} />}
      <input type="hidden" name="role" value={role} />

      {state?.error && (
        <motion.div
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-start gap-2 rounded-xl border border-red-200 dark:border-red-500/30 bg-red-50 dark:bg-red-500/10 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:text-red-300"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{state.error}</span>
        </motion.div>
      )}

      {/* Role Selector */}
      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
          I am signing up as
        </label>
        <div className="grid grid-cols-2 gap-2.5">
          {(
            [
              { key: 'landlord', title: 'Landlord', sub: 'Manage units', icon: Building2 },
              { key: 'tenant', title: 'Tenant', sub: 'Pay & passport', icon: KeyRound },
            ] as const
          ).map((opt) => {
            const Icon = opt.icon
            const active = role === opt.key
            return (
              <motion.button
                key={opt.key}
                type="button"
                whileTap={{ scale: 0.98 }}
                onClick={() => setRole(opt.key)}
                className={`flex items-center gap-2.5 rounded-xl border p-3 text-left cursor-pointer transition-all ${
                  active
                    ? 'border-zinc-900 dark:border-white bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 shadow-xs'
                    : 'border-zinc-200/90 dark:border-white/10 bg-zinc-50/70 dark:bg-[#18181B] text-zinc-700 dark:text-zinc-300 hover:border-zinc-300 dark:hover:border-white/20'
                }`}
              >
                <div
                  className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 ${
                    active
                      ? 'bg-white/15 dark:bg-zinc-900/10 text-white dark:text-zinc-950'
                      : 'bg-white dark:bg-white/5 text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-white/10'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-bold">{opt.title}</p>
                  <p
                    className={`text-[10px] ${
                      active
                        ? 'text-zinc-300 dark:text-zinc-600'
                        : 'text-zinc-500 dark:text-zinc-400'
                    }`}
                  >
                    {opt.sub}
                  </p>
                </div>
              </motion.button>
            )
          })}
        </div>
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Full Name</label>
        <div className="relative">
          <User className="h-4 w-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            name="name"
            required
            placeholder="Alex Rivera"
            className="w-full rounded-xl border border-zinc-200/90 dark:border-white/10 bg-zinc-50/60 dark:bg-[#18181B] pl-10 pr-3.5 py-2.5 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 outline-none focus:bg-white dark:focus:bg-[#18181B] focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
          Email address
        </label>
        <div className="relative">
          <Mail className="h-4 w-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            name="email"
            type="email"
            required
            placeholder="you@example.com"
            className="w-full rounded-xl border border-zinc-200/90 dark:border-white/10 bg-zinc-50/60 dark:bg-[#18181B] pl-10 pr-3.5 py-2.5 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 outline-none focus:bg-white dark:focus:bg-[#18181B] focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Password</label>
        <div className="relative">
          <Lock className="h-4 w-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            name="password"
            type={showPassword ? 'text' : 'password'}
            required
            minLength={6}
            placeholder="Min. 6 characters"
            className="w-full rounded-xl border border-zinc-200/90 dark:border-white/10 bg-zinc-50/60 dark:bg-[#18181B] pl-10 pr-10 py-2.5 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 outline-none focus:bg-white dark:focus:bg-[#18181B] focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition"
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/10 cursor-pointer transition"
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      </div>

      <SubmitButton pendingText="Creating account..." className="w-full mt-2">
        Create {role === 'landlord' ? 'Landlord' : 'Tenant'} Account
      </SubmitButton>
    </motion.form>
  )
}
