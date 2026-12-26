'use client'

import { useFormStatus } from 'react-dom'
import { Loader2 } from 'lucide-react'
import { motion } from 'framer-motion'

type Variant = 'primary' | 'secondary' | 'danger' | 'success' | 'ghost'
type Size = 'sm' | 'md'

const variantClasses: Record<Variant, string> = {
  primary:
    'bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 shadow-xs border border-zinc-900 dark:border-white',
  secondary:
    'bg-white text-zinc-800 hover:bg-zinc-50 border border-zinc-200/90 dark:bg-[#18181B] dark:text-zinc-200 dark:border-white/10 dark:hover:bg-white/10 shadow-xs',
  danger:
    'bg-red-600 text-white hover:bg-red-700 dark:bg-red-600 dark:hover:bg-red-500 shadow-xs border border-red-600',
  success:
    'bg-emerald-600 text-white hover:bg-emerald-700 dark:bg-emerald-600 dark:hover:bg-emerald-500 shadow-xs border border-emerald-600',
  ghost:
    'bg-transparent text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-white/10 border border-transparent',
}

const sizeClasses: Record<Size, string> = {
  sm: 'px-3 py-1.5 text-xs rounded-lg',
  md: 'px-4 py-2.5 text-sm rounded-xl',
}

export function SubmitButton({
  children,
  pendingText = 'Working...',
  variant = 'primary',
  size = 'md',
  className = '',
}: {
  children: React.ReactNode
  pendingText?: string
  variant?: Variant
  size?: Size
  className?: string
}) {
  const { pending } = useFormStatus()

  return (
    <motion.button
      type="submit"
      disabled={pending}
      whileTap={pending ? undefined : { scale: 0.98 }}
      className={`inline-flex items-center justify-center gap-2 font-medium cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/40 disabled:opacity-60 disabled:cursor-not-allowed ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
    >
      {pending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
      <span>{pending ? pendingText : children}</span>
    </motion.button>
  )
}
