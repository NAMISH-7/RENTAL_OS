'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import {
  AlertCircle,
  Bell,
  Check,
  CheckCheck,
  FileText,
  Megaphone,
  MessageSquare,
  Wallet,
  X,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import {
  markAllNotificationsRead,
  markNotificationRead,
} from '@/app/actions/notifications'
import type {
  NotificationCategory,
  NotificationItem,
  NotificationTarget,
} from '@/lib/notifications'

type FilterKey = 'all' | 'dues' | 'messages' | 'notices'

function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - Date.parse(iso)
  if (Number.isNaN(diffMs)) return ''
  const mins = Math.floor(diffMs / 60000)
  if (mins < 1) return 'Just now'
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  const days = Math.floor(hrs / 24)
  if (days < 7) return `${days}d ago`
  return new Date(iso).toLocaleDateString()
}

function CategoryIcon({
  category,
  priority,
}: {
  category: NotificationCategory
  priority: NotificationItem['priority']
}) {
  if (category === 'dues') {
    return (
      <div
        className={`h-8 w-8 rounded-xl flex items-center justify-center shrink-0 ${
          priority === 'urgent'
            ? 'bg-red-500/15 text-red-600 dark:text-red-400'
            : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
        }`}
      >
        <Wallet className="h-4 w-4" />
      </div>
    )
  }
  if (category === 'messages') {
    return (
      <div className="h-8 w-8 rounded-xl bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
        <MessageSquare className="h-4 w-4" />
      </div>
    )
  }
  if (category === 'notices') {
    return (
      <div
        className={`h-8 w-8 rounded-xl flex items-center justify-center shrink-0 ${
          priority === 'urgent'
            ? 'bg-red-500/15 text-red-600 dark:text-red-400'
            : 'bg-zinc-100 dark:bg-white/10 text-zinc-700 dark:text-zinc-200'
        }`}
      >
        <Megaphone className="h-4 w-4" />
      </div>
    )
  }
  return (
    <div
      className={`h-8 w-8 rounded-xl flex items-center justify-center shrink-0 ${
        priority === 'urgent'
          ? 'bg-red-500/15 text-red-600 dark:text-red-400'
          : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
      }`}
    >
      {priority === 'urgent' ? (
        <AlertCircle className="h-4 w-4" />
      ) : (
        <FileText className="h-4 w-4" />
      )}
    </div>
  )
}

export function NotificationBell({
  userId,
  items,
  onNavigate,
}: {
  userId: string
  items: NotificationItem[]
  onNavigate?: (target: NotificationTarget) => void
}) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [filter, setFilter] = useState<FilterKey>('all')
  const [unreadOnly, setUnreadOnly] = useState(false)
  const [localReadKeys, setLocalReadKeys] = useState<string[]>([])
  const containerRef = useRef<HTMLDivElement | null>(null)
  const refreshTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const localReadSet = new Set(localReadKeys)
  const effectiveItems = items.map((item) => ({
    ...item,
    isRead: item.isRead || localReadSet.has(item.key),
  }))

  const unreadItems = effectiveItems.filter((i) => !i.isRead)
  const unreadCount = unreadItems.length
  const hasUrgentUnread = unreadItems.some(
    (i) => i.priority === 'urgent' || (i.category === 'dues' && i.priority === 'high')
  )

  const filteredItems = effectiveItems.filter((i) => {
    if (unreadOnly && i.isRead) return false
    if (filter !== 'all' && i.category !== filter) return false
    return true
  })

  // Close on click-outside & Escape
  useEffect(() => {
    if (!open) return
    const handlePointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  // Live Realtime updates for messages, notices, and maintenance tickets
  useEffect(() => {
    const supabase = createClient()
    const scheduleRefresh = () => {
      if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current)
      refreshTimerRef.current = setTimeout(() => {
        router.refresh()
      }, 350)
    }

    const channel = supabase
      .channel(`notif-center-${userId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages', filter: `receiver_id=eq.${userId}` },
        scheduleRefresh
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'notices' },
        scheduleRefresh
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'maintenance_tickets' },
        scheduleRefresh
      )
      .subscribe()

    return () => {
      if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current)
      supabase.removeChannel(channel)
    }
  }, [userId, router])

  const handleMarkOne = async (key: string) => {
    setLocalReadKeys((prev) => (prev.includes(key) ? prev : [...prev, key]))
    await markNotificationRead(key)
  }

  const handleMarkAll = async () => {
    const keys = unreadItems.map((i) => i.key)
    if (keys.length === 0) return
    setLocalReadKeys((prev) => Array.from(new Set([...prev, ...keys])))
    await markAllNotificationsRead(keys)
  }

  const handleItemClick = async (item: NotificationItem) => {
    if (!item.isRead) {
      setLocalReadKeys((prev) => (prev.includes(item.key) ? prev : [...prev, item.key]))
      markNotificationRead(item.key)
    }
    setOpen(false)
    onNavigate?.(item.target)
  }

  return (
    <div ref={containerRef} className="relative">
      {/* Bell Button */}
      <motion.button
        type="button"
        whileTap={{ scale: 0.92 }}
        onClick={() => setOpen((o) => !o)}
        aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}
        aria-expanded={open}
        className="relative h-9 w-9 rounded-xl border border-zinc-200/90 dark:border-white/10 bg-white dark:bg-[#111113] text-zinc-600 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white hover:border-zinc-300 dark:hover:border-white/20 flex items-center justify-center cursor-pointer shadow-xs transition-colors"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span
            className={`absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold text-white flex items-center justify-center ring-2 ring-[#FAFAFA] dark:ring-[#09090B] ${
              hasUrgentUnread ? 'bg-red-600' : 'bg-indigo-600'
            }`}
          >
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </motion.button>

      {/* Responsive Dropdown Popover / Mobile Sheet */}
      <AnimatePresence>
        {open && (
          <motion.div
            role="dialog"
            aria-label="Notification Center"
            initial={{ opacity: 0, y: 8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.97 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-x-3 top-18 sm:inset-x-auto sm:absolute sm:right-0 sm:top-11 sm:w-[400px] z-50 rounded-2xl border border-zinc-200/90 dark:border-white/10 bg-white dark:bg-[#111113] shadow-2xl shadow-zinc-950/15 dark:shadow-black/60 overflow-hidden"
          >
            {/* Header */}
            <div className="px-4 py-3.5 border-b border-zinc-100 dark:border-white/10 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-zinc-950 dark:text-white">
                  Notifications
                </h2>
                {unreadCount > 0 && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      hasUrgentUnread
                        ? 'bg-red-500/10 text-red-600 dark:text-red-400'
                        : 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400'
                    }`}
                  >
                    {unreadCount} new
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={handleMarkAll}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:bg-indigo-500/10 cursor-pointer transition"
                  >
                    <CheckCheck className="h-3.5 w-3.5" />
                    <span>Mark all read</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close notifications"
                  className="h-7 w-7 rounded-lg text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-white/10 flex items-center justify-center cursor-pointer transition"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Category Filters + Unread Toggle */}
            <div className="px-4 py-2.5 border-b border-zinc-100 dark:border-white/10 bg-zinc-50/70 dark:bg-[#18181B]/60 flex items-center justify-between gap-2 overflow-x-auto">
              <div className="flex items-center gap-1">
                {(
                  [
                    { key: 'all', label: 'All' },
                    { key: 'dues', label: 'Dues' },
                    { key: 'messages', label: 'Messages' },
                    { key: 'notices', label: 'Notices' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => setFilter(f.key)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer transition ${
                      filter === f.key
                        ? 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-950'
                        : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setUnreadOnly((v) => !v)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer shrink-0 transition ${
                  unreadOnly
                    ? 'border-indigo-500/30 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300'
                    : 'border-zinc-200 dark:border-white/10 text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                }`}
              >
                Unread
              </button>
            </div>

            {/* Feed List */}
            <div className="max-h-[380px] overflow-y-auto divide-y divide-zinc-100 dark:divide-white/5">
              {filteredItems.length === 0 ? (
                <div className="p-10 text-center space-y-2">
                  <div className="h-10 w-10 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
                    <CheckCheck className="h-5 w-5" />
                  </div>
                  <p className="text-xs font-bold text-zinc-900 dark:text-white">
                    You&apos;re all caught up
                  </p>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    No {unreadOnly ? 'unread ' : ''}
                    {filter === 'all' ? '' : `${filter} `}notifications right now.
                  </p>
                </div>
              ) : (
                filteredItems.map((item) => (
                  <div
                    key={item.key}
                    className={`px-4 py-3 flex items-start gap-3 transition-colors ${
                      !item.isRead
                        ? 'bg-indigo-500/[0.04] dark:bg-indigo-500/[0.08]'
                        : 'hover:bg-zinc-50 dark:hover:bg-white/[0.02]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleItemClick(item)}
                      className="flex-1 flex items-start gap-3 text-left min-w-0 cursor-pointer"
                    >
                      <CategoryIcon category={item.category} priority={item.priority} />
                      <div className="flex-1 min-w-0 space-y-0.5">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-bold text-zinc-950 dark:text-white truncate">
                            {item.title}
                          </p>
                          <span className="text-[10px] text-zinc-400 shrink-0">
                            {formatRelativeTime(item.timestamp)}
                          </span>
                        </div>
                        <p className="text-[11px] text-zinc-600 dark:text-zinc-400 line-clamp-2 leading-relaxed">
                          {item.description}
                        </p>
                        {item.persistent && (
                          <span
                            className={`inline-block mt-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              item.priority === 'urgent'
                                ? 'bg-red-500/10 text-red-600 dark:text-red-400'
                                : 'bg-amber-500/10 text-amber-700 dark:text-amber-300'
                            }`}
                          >
                            Action needed until paid
                          </span>
                        )}
                      </div>
                    </button>

                    {!item.isRead && (
                      <button
                        type="button"
                        title="Mark as read"
                        aria-label="Mark as read"
                        onClick={() => handleMarkOne(item.key)}
                        className="mt-1 h-6 w-6 rounded-md text-zinc-400 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-zinc-100 dark:hover:bg-white/10 flex items-center justify-center shrink-0 cursor-pointer transition"
                      >
                        <Check className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
