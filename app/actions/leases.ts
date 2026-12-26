'use server'

import { createClient } from '@/lib/supabase/server'
import { askGeminiJSON } from '@/lib/supabase/ai'
import { revalidatePath } from 'next/cache'

type LeaseAnalysis = {
  summary: string
  red_flags: string[]
}

export async function analyzeLease(formData: FormData): Promise<void> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return

  const unitId = String(formData.get('unitId') || '')
  const rawText = String(formData.get('rawText') || '').trim()
  if (!unitId || !rawText) return

  const { data: unit } = await supabase
    .from('units')
    .select('id')
    .eq('id', unitId)
    .eq('landlord_id', user.id)
    .maybeSingle()

  if (!unit) return

  let summary = 'Could not generate summary.'
  let redFlags = 'None detected.'

  try {
    const result = await askGeminiJSON<LeaseAnalysis>(
      `Analyze this residential lease agreement text:
"${rawText}"

Return JSON with keys:
- "summary": 2-3 sentence plain-English summary of key terms (rent, duration, notice period, rules).
- "red_flags": array of short strings highlighting unusual, unfair, or risky clauses (empty array if none).`
    )

    summary = result.summary || summary
    redFlags = result.red_flags?.length ? result.red_flags.join(' • ') : 'No major red flags found.'
  } catch (err) {
    console.error('Gemini lease analysis error:', err)
  }

  await supabase.from('leases').insert({
    unit_id: unitId,
    raw_text: rawText,
    ai_summary: summary,
    red_flags: redFlags,
  })

  revalidatePath('/landlord')
  revalidatePath('/tenant')
}
