import { getRentDueInfo } from '@/lib/rent'
import type { MessageRecord } from '@/app/actions/messages'
import type { DocumentRow } from '@/components/DocumentsVaultPanel'
import type { NoticeRow } from '@/components/LandlordNoticesPanel'

export type NotificationCategory = 'dues' | 'messages' | 'notices' | 'activity'
export type NotificationPriority = 'urgent' | 'high' | 'normal'

export type NotificationTarget =
  | { kind: 'landlord'; section: 'overview' | 'payments' | 'maintenance' | 'notices' | 'messages'; unitId?: string }
  | { kind: 'tenant'; tab: 'payments' | 'maintenance' | 'documents' | 'notices' | 'messages' }

export type NotificationItem = {
  key: string
  category: NotificationCategory
  priority: NotificationPriority
  title: string
  description: string
  timestamp: string
  isRead: boolean
  persistent?: boolean
  target: NotificationTarget
}

const PRIORITY_RANK: Record<NotificationPriority, number> = {
  urgent: 0,
  high: 1,
  normal: 2,
}

function sortNotifications(items: NotificationItem[]): NotificationItem[] {
  return [...items].sort((a, b) => {
    if (a.isRead !== b.isRead) return a.isRead ? 1 : -1
    const pDiff = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]
    if (pDiff !== 0) return pDiff
    return b.timestamp.localeCompare(a.timestamp)
  })
}

type LandlordUnitInput = {
  id: string
  label: string
  tenant_id: string | null
  tenant: { name: string; email: string } | null
  payments: { id: string; amount: number; due_date: string; paid_at: string | null }[] | null
  maintenance_tickets:
    | { id: string; description: string; category: string; urgency: string; status: string }[]
    | null
}

export function buildLandlordNotifications({
  currentUserId,
  units,
  documents,
  notices,
  messages,
  readKeys,
  today,
}: {
  currentUserId: string
  units: LandlordUnitInput[]
  documents: DocumentRow[]
  notices: NoticeRow[]
  messages: MessageRecord[]
  readKeys: string[]
  today: string
}): NotificationItem[] {
  const readSet = new Set(readKeys)
  const items: NotificationItem[] = []
  const nowIso = new Date().toISOString()

  // 1. Rent Dues (overdue, <7d due soon, and recent paid)
  for (const unit of units) {
    for (const p of unit.payments || []) {
      if (!p.paid_at) {
        const info = getRentDueInfo(p.due_date, today)
        if (info.isOverdue || info.isDueSoon) {
          const key = `rent:${p.id}`
          items.push({
            key,
            category: 'dues',
            priority: info.isOverdue ? 'urgent' : 'high',
            title: info.isOverdue
              ? `Rent Overdue · ${unit.label}`
              : `Rent Due Soon · ${unit.label}`,
            description: `₹${Number(p.amount).toLocaleString()} (${info.label}) · ${
              unit.tenant?.name || 'Tenant'
            }`,
            timestamp: `${p.due_date}T00:00:00Z`,
            isRead: readSet.has(key),
            persistent: true,
            target: { kind: 'landlord', section: 'payments', unitId: unit.id },
          })
        }
      } else {
        const paidKey = `rent_paid:${p.id}`
        const paidAgeDays =
          (Date.now() - Date.parse(p.paid_at)) / (1000 * 60 * 60 * 24)
        if (paidAgeDays <= 14) {
          items.push({
            key: paidKey,
            category: 'dues',
            priority: 'normal',
            title: `Rent Paid · ${unit.label}`,
            description: `${unit.tenant?.name || 'Tenant'} paid ₹${Number(
              p.amount
            ).toLocaleString()} for ${p.due_date}`,
            timestamp: p.paid_at,
            isRead: readSet.has(paidKey),
            target: { kind: 'landlord', section: 'payments', unitId: unit.id },
          })
        }
      }
    }

    // 2. Open Maintenance Tickets
    for (const t of unit.maintenance_tickets || []) {
      if (t.status !== 'resolved') {
        const key = `ticket:${t.id}`
        const isUrgent = t.urgency === 'emergency' || t.urgency === 'high'
        items.push({
          key,
          category: 'activity',
          priority: isUrgent ? 'urgent' : 'high',
          title: `${t.category} Issue · ${unit.label}`,
          description: `${t.urgency.toUpperCase()}: ${t.description.slice(0, 90)}`,
          timestamp: nowIso,
          isRead: readSet.has(key),
          target: { kind: 'landlord', section: 'maintenance', unitId: unit.id },
        })
      }
    }
  }

  // 3. Unread / Recent Incoming Tenant Messages (latest per unit)
  const latestIncomingByUnit = new Map<string, { msg: MessageRecord; unreadCount: number }>()
  for (const m of messages) {
    if (m.receiver_id !== currentUserId) continue
    const existing = latestIncomingByUnit.get(m.unit_id)
    const unreadInc = m.read_at ? 0 : 1
    if (!existing || m.created_at > existing.msg.created_at) {
      latestIncomingByUnit.set(m.unit_id, {
        msg: m,
        unreadCount: (existing?.unreadCount || 0) + unreadInc,
      })
    } else if (unreadInc) {
      existing.unreadCount += 1
    }
  }

  for (const [unitId, entry] of latestIncomingByUnit.entries()) {
    const unit = units.find((u) => u.id === unitId)
    const key = `msg:${entry.msg.id}`
    const isRead = Boolean(entry.msg.read_at) || readSet.has(key)
    items.push({
      key,
      category: 'messages',
      priority: isRead ? 'normal' : 'high',
      title: `${unit?.tenant?.name || 'Tenant'} (${unit?.label || 'Unit'})`,
      description:
        entry.unreadCount > 1
          ? `${entry.unreadCount} unread messages · "${entry.msg.content.slice(0, 60)}"`
          : entry.msg.content.slice(0, 90),
      timestamp: entry.msg.created_at,
      isRead,
      target: { kind: 'landlord', section: 'messages', unitId },
    })
  }

  // 4. Recent Tenant Notice Acknowledgements
  for (const n of notices) {
    for (const ack of n.notice_acknowledgements || []) {
      if (!ack.acknowledged_at) continue
      const unit = units.find((u) => u.tenant_id === ack.tenant_id)
      const key = `notice_ack:${ack.id}`
      items.push({
        key,
        category: 'notices',
        priority: 'normal',
        title: `Notice Acknowledged`,
        description: `${unit?.tenant?.name || 'Tenant'} acknowledged "${n.title}"`,
        timestamp: ack.acknowledged_at,
        isRead: readSet.has(key),
        target: { kind: 'landlord', section: 'notices' },
      })
    }
  }

  // 5. Tenant-uploaded Documents
  for (const doc of documents) {
    if (doc.uploaded_by === currentUserId) continue
    const unit = units.find((u) => u.id === doc.unit_id)
    const key = `doc:${doc.id}`
    items.push({
      key,
      category: 'activity',
      priority: 'normal',
      title: `New Document · ${unit?.label || 'Unit'}`,
      description: `${unit?.tenant?.name || 'Tenant'} uploaded "${doc.title}" (${doc.category})`,
      timestamp: doc.created_at,
      isRead: readSet.has(key),
      target: { kind: 'landlord', section: 'overview', unitId: doc.unit_id },
    })
  }

  return sortNotifications(items).slice(0, 30)
}

type TenantUnitInput = {
  id: string
  label: string
  landlord: { name: string; email: string } | null
  payments: { id: string; amount: number; due_date: string; paid_at: string | null }[] | null
  maintenance_tickets:
    | {
        id: string
        description: string
        category: string
        urgency: string
        status: string
        created_at: string
      }[]
    | null
}

export function buildTenantNotifications({
  currentUserId,
  unit,
  documents,
  notices,
  messages,
  readKeys,
  today,
}: {
  currentUserId: string
  unit: TenantUnitInput | null
  documents: DocumentRow[]
  notices: NoticeRow[]
  messages: MessageRecord[]
  readKeys: string[]
  today: string
}): NotificationItem[] {
  if (!unit) return []

  const readSet = new Set(readKeys)
  const items: NotificationItem[] = []

  // 1. Upcoming Rent Due (< 7 days) & Overdue
  for (const p of unit.payments || []) {
    if (p.paid_at) continue
    const info = getRentDueInfo(p.due_date, today)
    if (info.isOverdue || info.isDueSoon) {
      const key = `rent:${p.id}`
      items.push({
        key,
        category: 'dues',
        priority: info.isOverdue ? 'urgent' : 'high',
        title: info.isOverdue ? 'Rent Overdue' : `Rent ${info.label}`,
        description: `₹${Number(p.amount).toLocaleString()} due on ${p.due_date}`,
        timestamp: `${p.due_date}T00:00:00Z`,
        isRead: readSet.has(key),
        persistent: true,
        target: { kind: 'tenant', tab: 'payments' },
      })
    }
  }

  // 2. Landlord Notices & Rule Updates
  for (const n of notices) {
    const acked = (n.notice_acknowledgements || []).some(
      (a) => a.tenant_id === currentUserId && a.acknowledged_at
    )
    const key = `notice:${n.id}`
    items.push({
      key,
      category: 'notices',
      priority: !acked && n.is_important ? 'urgent' : !acked ? 'high' : 'normal',
      title: n.title,
      description: `${n.category} · ${n.body.slice(0, 85)}`,
      timestamp: n.created_at,
      isRead: acked || readSet.has(key),
      target: { kind: 'tenant', tab: 'notices' },
    })
  }

  // 3. Incoming Landlord Messages
  const incomingMsgs = messages.filter((m) => m.receiver_id === currentUserId)
  if (incomingMsgs.length > 0) {
    const latest = incomingMsgs[incomingMsgs.length - 1]
    const unreadCount = incomingMsgs.filter((m) => !m.read_at).length
    const key = `msg:${latest.id}`
    const isRead = unreadCount === 0 || readSet.has(key)
    items.push({
      key,
      category: 'messages',
      priority: isRead ? 'normal' : 'high',
      title: `Message from ${unit.landlord?.name || 'Landlord'}`,
      description:
        unreadCount > 1
          ? `${unreadCount} unread messages · "${latest.content.slice(0, 60)}"`
          : latest.content.slice(0, 90),
      timestamp: latest.created_at,
      isRead,
      target: { kind: 'tenant', tab: 'messages' },
    })
  }

  // 4. Newly Uploaded Documents by Landlord
  for (const doc of documents) {
    if (doc.uploaded_by === currentUserId) continue
    const key = `doc:${doc.id}`
    items.push({
      key,
      category: 'activity',
      priority: 'normal',
      title: `New ${doc.category} Shared`,
      description: `"${doc.title}" is available in your Documents Vault`,
      timestamp: doc.created_at,
      isRead: readSet.has(key),
      target: { kind: 'tenant', tab: 'documents' },
    })
  }

  // 5. Resolved Maintenance Tickets
  for (const t of unit.maintenance_tickets || []) {
    if (t.status !== 'resolved') continue
    const key = `ticket_resolved:${t.id}`
    items.push({
      key,
      category: 'activity',
      priority: 'normal',
      title: `Maintenance Resolved · ${t.category}`,
      description: t.description.slice(0, 90),
      timestamp: t.created_at,
      isRead: readSet.has(key),
      target: { kind: 'tenant', tab: 'maintenance' },
    })
  }

  return sortNotifications(items).slice(0, 30)
}
