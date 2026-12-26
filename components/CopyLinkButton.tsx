'use client'

import { useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'

export function CopyLinkButton({
  path,
  label = 'Copy Link',
  copiedLabel = 'Copied!',
  variant = 'default',
  className = '',
}: {
  path: string
  label?: string
  copiedLabel?: string
  variant?: 'default' | 'dark'
  className?: string
}) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    const url = path.startsWith('http') ? path : `${window.location.origin}${path}`
    await navigator.clipboard.writeText(url)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const base =
    variant === 'dark'
      ? 'bg-white/10 hover:bg-white/15 text-white border border-white/15'
      : 'bg-white hover:bg-zinc-50 text-zinc-700 hover:text-zinc-950 border border-zinc-200/90 dark:bg-[#18181B] dark:hover:bg-white/10 dark:text-zinc-200 dark:border-white/10 shadow-xs'

  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.97 }}
      onClick={handleCopy}
      className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors ${base} ${className}`}
    >
      <AnimatePresence mode="wait" initial={false}>
        {copied ? (
          <motion.span
            key="copied"
            initial={{ scale: 0.7, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.7, opacity: 0 }}
            transition={{ duration: 0.14 }}
            className="inline-flex items-center gap-1.5"
          >
            <Check
              className={`h-3.5 w-3.5 ${
                variant === 'dark' ? 'text-emerald-400' : 'text-emerald-600 dark:text-emerald-400'
              }`}
            />
            <span
              className={
                variant === 'dark' ? 'text-emerald-300' : 'text-emerald-700 dark:text-emerald-400'
              }
            >
              {copiedLabel}
            </span>
          </motion.span>
        ) : (
          <motion.span
            key="copy"
            initial={{ scale: 0.7, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.7, opacity: 0 }}
            transition={{ duration: 0.14 }}
            className="inline-flex items-center gap-1.5"
          >
            <Copy className="h-3.5 w-3.5 opacity-70" />
            <span>{label}</span>
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  )
}
