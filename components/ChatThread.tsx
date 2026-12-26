'use client'

import { useEffect, useRef, useState } from 'react'
import { Check, CheckCheck, Loader2, MessageSquare, Send } from 'lucide-react'
import { motion } from 'framer-motion'
import { createClient } from '@/lib/supabase/client'
import { markThreadRead, sendMessage, type MessageRecord } from '@/app/actions/messages'

export function ChatThread({
  unitId,
  currentUserId,
  peerName,
  peerSubtext,
  initialMessages,
}: {
  unitId: string
  currentUserId: string
  peerName: string
  peerSubtext?: string
  initialMessages: MessageRecord[]
}) {
  const [messages, setMessages] = useState<MessageRecord[]>(initialMessages)
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const bottomRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages.length])

  // Mark incoming messages read when thread opens
  useEffect(() => {
    const hasUnread = messages.some(
      (m) => m.receiver_id === currentUserId && !m.read_at
    )
    if (hasUnread) {
      markThreadRead(unitId)
    }
  }, [unitId, currentUserId, messages])

  // Subscribe to Supabase Realtime postgres_changes on public.messages
  useEffect(() => {
    const supabase = createClient()
    const channel = supabase
      .channel(`messages-unit-${unitId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `unit_id=eq.${unitId}`,
        },
        (payload) => {
          const incoming = payload.new as MessageRecord
          setMessages((prev) => {
            if (prev.some((m) => m.id === incoming.id)) return prev
            return [...prev, incoming]
          })
          if (incoming.receiver_id === currentUserId) {
            markThreadRead(unitId)
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'messages',
          filter: `unit_id=eq.${unitId}`,
        },
        (payload) => {
          const updated = payload.new as MessageRecord
          setMessages((prev) =>
            prev.map((m) => (m.id === updated.id ? updated : m))
          )
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [unitId, currentUserId])

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault()
    const text = input.trim()
    if (!text || sending) return

    setError(null)
    setInput('')
    setSending(true)

    const optimisticId = `temp-${Date.now()}`
    const optimisticMsg: MessageRecord = {
      id: optimisticId,
      unit_id: unitId,
      sender_id: currentUserId,
      receiver_id: '',
      content: text,
      read_at: null,
      created_at: new Date().toISOString(),
    }

    setMessages((prev) => [...prev, optimisticMsg])

    const res = await sendMessage(unitId, text)
    setSending(false)

    if (res.error || !res.message) {
      setError(res.error || 'Failed to send message.')
      setMessages((prev) => prev.filter((m) => m.id !== optimisticId))
      setInput(text)
      return
    }

    const saved = res.message
    setMessages((prev) => {
      const withoutTemp = prev.filter((m) => m.id !== optimisticId)
      if (withoutTemp.some((m) => m.id === saved.id)) return withoutTemp
      return [...withoutTemp, saved]
    })
  }

  return (
    <div className="flex flex-col h-[520px] rounded-2xl border border-zinc-200/90 dark:border-white/10 bg-white dark:bg-[#111113] overflow-hidden shadow-xs">
      {/* Chat Header */}
      <div className="px-5 py-3.5 border-b border-zinc-100 dark:border-white/10 bg-zinc-50/70 dark:bg-[#18181B]/60 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-full bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 text-xs font-bold flex items-center justify-center">
            {peerName ? peerName[0].toUpperCase() : '?'}
          </div>
          <div>
            <p className="text-xs font-bold text-zinc-950 dark:text-white">{peerName}</p>
            {peerSubtext && (
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">{peerSubtext}</p>
            )}
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          Live
        </span>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center space-y-2 text-zinc-400">
            <MessageSquare className="h-7 w-7 opacity-50" />
            <p className="text-xs font-medium text-zinc-600 dark:text-zinc-300">
              No messages yet
            </p>
            <p className="text-[11px] max-w-xs">
              Start a direct conversation with {peerName}. Messages are private to this unit.
            </p>
          </div>
        ) : (
          messages.map((m) => {
            const isMine = m.sender_id === currentUserId
            const isPending = m.id.startsWith('temp-')
            return (
              <div
                key={m.id}
                className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-xs space-y-1 ${
                    isMine
                      ? 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 rounded-br-sm'
                      : 'bg-zinc-100 dark:bg-[#18181B] text-zinc-900 dark:text-zinc-100 border border-zinc-200/70 dark:border-white/10 rounded-bl-sm'
                  } ${isPending ? 'opacity-70' : ''}`}
                >
                  <p className="leading-relaxed whitespace-pre-wrap break-words">{m.content}</p>
                  <div
                    className={`flex items-center justify-end gap-1 text-[10px] ${
                      isMine
                        ? 'text-zinc-300 dark:text-zinc-500'
                        : 'text-zinc-400 dark:text-zinc-500'
                    }`}
                  >
                    <span>
                      {new Date(m.created_at).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                    {isMine &&
                      (m.read_at ? (
                        <CheckCheck className="h-3 w-3 text-emerald-400 dark:text-emerald-600" />
                      ) : (
                        <Check className="h-3 w-3 opacity-70" />
                      ))}
                  </div>
                </div>
              </div>
            )
          })
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input Bar */}
      <form
        onSubmit={handleSend}
        className="p-3 border-t border-zinc-100 dark:border-white/10 bg-zinc-50/70 dark:bg-[#18181B]/60 space-y-1.5"
      >
        {error && <p className="text-[11px] text-red-600 dark:text-red-400 px-1">{error}</p>}
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={`Message ${peerName}...`}
            className="flex-1 rounded-xl border border-zinc-200/90 dark:border-white/10 bg-white dark:bg-[#111113] px-3.5 py-2.5 text-xs text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition"
          />
          <motion.button
            type="submit"
            disabled={sending || !input.trim()}
            whileTap={{ scale: 0.96 }}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 px-4 py-2.5 text-xs font-semibold hover:bg-zinc-800 dark:hover:bg-zinc-200 disabled:opacity-50 cursor-pointer transition"
          >
            {sending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Send className="h-3.5 w-3.5" />
            )}
            <span>Send</span>
          </motion.button>
        </div>
      </form>
    </div>
  )
}
