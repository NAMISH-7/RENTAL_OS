'use server'

import { createClient } from '@/lib/supabase/server'
import { askGeminiJSON, type ImageInput } from '@/lib/supabase/ai'
import { revalidatePath } from 'next/cache'

type DamageDiff = {
  new_damage: string[]
  normal_wear: string[]
  verdict: string
}

async function fetchImageAsInput(url: string): Promise<ImageInput | null> {
  try {
    const res = await fetch(url)
    if (!res.ok) return null
    const mimeType = res.headers.get('content-type') || 'image/jpeg'
    const buffer = Buffer.from(await res.arrayBuffer())
    return { base64: buffer.toString('base64'), mimeType }
  } catch {
    return null
  }
}

export async function saveInspection(formData: FormData): Promise<void> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return

  const unitId = String(formData.get('unitId') || '')
  const type = String(formData.get('type') || '') as 'move_in' | 'move_out'
  const notes = String(formData.get('notes') || '').trim()
  const file = formData.get('photo') as File | null

  if (!unitId || !notes || !['move_in', 'move_out'].includes(type)) return

  const { data: unit } = await supabase
    .from('units')
    .select('id')
    .eq('id', unitId)
    .eq('landlord_id', user.id)
    .maybeSingle()

  if (!unit) return

  let photoUrl: string | null = null
  let moveOutImage: ImageInput | undefined

  if (file && file.size > 0) {
    const bytes = await file.arrayBuffer()
    const buffer = Buffer.from(bytes)
    moveOutImage = { base64: buffer.toString('base64'), mimeType: file.type }

    const path = `inspections/${unitId}/${Date.now()}-${file.name}`
    const { error } = await supabase.storage
      .from('rental-photos')
      .upload(path, buffer, { contentType: file.type })

    if (!error) {
      const { data } = supabase.storage.from('rental-photos').getPublicUrl(path)
      photoUrl = data.publicUrl
    }
  }

  let aiReport: string | null = null

  if (type === 'move_out') {
    const { data: moveIn } = await supabase
      .from('inspections')
      .select('notes, photo_url')
      .eq('unit_id', unitId)
      .eq('type', 'move_in')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle()

    if (moveIn?.notes) {
      const images: ImageInput[] = []
      const photoContext: string[] = []

      if (moveIn.photo_url) {
        const moveInImage = await fetchImageAsInput(moveIn.photo_url)
        if (moveInImage) {
          images.push(moveInImage)
          photoContext.push('the move-in photo (first image)')
        }
      }
      if (moveOutImage) {
        images.push(moveOutImage)
        photoContext.push(
          images.length === 2 ? 'the move-out photo (second image)' : 'the move-out photo'
        )
      }

      const photoNote = photoContext.length > 0 ? ` and ${photoContext.join(' compared with ')}` : ''

      try {
        const diff = await askGeminiJSON<DamageDiff>(
          `Compare these rental unit inspection notes${photoNote} to separate tenant-caused new damage from normal wear and tear.
Move-in notes: "${moveIn.notes}"
Move-out notes: "${notes}"

Return JSON with keys:
- "new_damage": array of short strings (items beyond normal wear)
- "normal_wear": array of short strings
- "verdict": 1-2 sentence deposit recommendation.`,
          images
        )

        const newDmg = diff.new_damage?.length ? diff.new_damage.join(', ') : 'None'
        const wear = diff.normal_wear?.length ? diff.normal_wear.join(', ') : 'None'
        aiReport = `New Damage: ${newDmg}\nNormal Wear: ${wear}\nVerdict: ${diff.verdict}`
      } catch (err) {
        console.error('Gemini inspection diff error:', err)
      }
    } else {
      aiReport = 'No move-in inspection found to compare against.'
    }
  }

  await supabase.from('inspections').insert({
    unit_id: unitId,
    type,
    notes,
    ai_report: aiReport,
    photo_url: photoUrl,
  })

  revalidatePath('/landlord')
}
