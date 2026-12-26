'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export async function markPaymentPaid(formData: FormData): Promise<void> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return

  const paymentId = String(formData.get('paymentId') || '')
  if (!paymentId) return

  const { data: payment } = await supabase
    .from('payments')
    .select('id, due_date, paid_at')
    .eq('id', paymentId)
    .eq('tenant_id', user.id)
    .single()

  if (!payment || payment.paid_at) return

  const now = new Date()
  const today = now.toISOString().split('T')[0]
  const onTime = today <= payment.due_date

  const { error: updateError } = await supabase
    .from('payments')
    .update({ paid_at: now.toISOString() })
    .eq('id', paymentId)
    .eq('tenant_id', user.id)

  if (updateError) return

  const weight = onTime ? 10 : 2
  const reason = onTime
    ? `On-time rent payment (${payment.due_date})`
    : `Late rent payment (${payment.due_date})`

  const { error: eventError } = await supabase.from('passport_events').insert({
    tenant_id: user.id,
    weight,
    reason,
  })

  if (eventError) {
    await supabase.from('passport_events').insert({
      tenant_id: user.id,
      weight,
      event_type: onTime ? 'on_time_rent' : 'late_rent',
    })
  }

  revalidatePath('/tenant')
  revalidatePath('/landlord')
  revalidatePath(`/passport/${user.id}`)
}

export async function generateNextRent(formData: FormData): Promise<void> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return

  const unitId = String(formData.get('unitId') || '')
  if (!unitId) return

  const { data: unit } = await supabase
    .from('units')
    .select('id, rent, tenant_id')
    .eq('id', unitId)
    .eq('landlord_id', user.id)
    .maybeSingle()

  if (!unit || !unit.tenant_id || !unit.rent) return

  const { data: latest } = await supabase
    .from('payments')
    .select('due_date')
    .eq('unit_id', unit.id)
    .order('due_date', { ascending: false })
    .limit(1)
    .maybeSingle()

  const baseDate = latest?.due_date ? new Date(latest.due_date) : new Date()
  baseDate.setMonth(baseDate.getMonth() + 1)
  const nextDue = baseDate.toISOString().split('T')[0]

  await supabase.from('payments').insert({
    unit_id: unit.id,
    tenant_id: unit.tenant_id,
    amount: unit.rent,
    due_date: nextDue,
  })

  revalidatePath('/landlord')
  revalidatePath('/tenant')
}
