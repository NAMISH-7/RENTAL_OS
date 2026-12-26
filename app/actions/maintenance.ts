'use server'

import { createClient } from '@/lib/supabase/server'
import { askGeminiJSON } from '@/lib/supabase/ai'
import { revalidatePath } from 'next/cache'

type TriageResult = {
  category: string
  urgency: 'low' | 'medium' | 'high' | 'emergency'
  advice: string
}

export async function createTicket(formData: FormData): Promise<void> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return

  const unitId = String(formData.get('unitId') || '')
  const description = String(formData.get('description') || '').trim()
  const file = formData.get('photo') as File | null
  if (!unitId || !description) return

  const { data: unit } = await supabase
    .from('units')
    .select('id')
    .eq('id', unitId)
    .eq('tenant_id', user.id)
    .maybeSingle()

  if (!unit) return

  let photoUrl: string | null = null
  let imageInput: { base64: string; mimeType: string } | undefined

  if (file && file.size > 0) {
    const bytes = await file.arrayBuffer()
    const buffer = Buffer.from(bytes)
    imageInput = { base64: buffer.toString('base64'), mimeType: file.type }

    const path = `tickets/${unitId}/${Date.now()}-${file.name}`
    const { error } = await supabase.storage
      .from('rental-photos')
      .upload(path, buffer, { contentType: file.type })

    if (!error) {
      const { data } = supabase.storage.from('rental-photos').getPublicUrl(path)
      photoUrl = data.publicUrl
    }
  }

  let triage: TriageResult = {
    category: 'General',
    urgency: 'medium',
    advice: 'Review the issue and schedule a technician if needed.',
  }

  try {
    triage = await askGeminiJSON<TriageResult>(
      `You are a property maintenance triage assistant. Analyze this tenant issue${imageInput ? ' and the attached photo' : ''}: "${description}".
Return JSON with keys:
- "category": one of "Plumbing", "Electrical", "HVAC", "Appliance", "Structural", "General"
- "urgency": one of "low", "medium", "high", "emergency"
- "advice": 1-2 short sentences of immediate action for the landlord or tenant.`,
      imageInput
    )
  } catch (err) {
    console.error('Gemini triage error:', err)
  }

  await supabase.from('maintenance_tickets').insert({
    unit_id: unitId,
    tenant_id: user.id,
    description,
    category: triage.category,
    urgency: triage.urgency,
    ai_advice: triage.advice,
    photo_url: photoUrl,
  })

  revalidatePath('/tenant')
  revalidatePath('/landlord')
}

export async function resolveTicket(formData: FormData): Promise<void> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return

  const ticketId = String(formData.get('ticketId') || '')
  if (!ticketId) return

  const { data: ticket } = await supabase
    .from('maintenance_tickets')
    .select('id, unit_id')
    .eq('id', ticketId)
    .maybeSingle()

  if (!ticket) return

  const { data: unit } = await supabase
    .from('units')
    .select('id')
    .eq('id', ticket.unit_id)
    .eq('landlord_id', user.id)
    .maybeSingle()

  if (!unit) return

  await supabase
    .from('maintenance_tickets')
    .update({ status: 'resolved' })
    .eq('id', ticketId)

  revalidatePath('/tenant')
  revalidatePath('/landlord')
}
